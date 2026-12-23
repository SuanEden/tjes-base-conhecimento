/* Recebe as alterações do site da Base de Conhecimento, confere a senha e grava no GitHub.
   Propriedades do script (Configurações do projeto): SENHA e GITHUB_TOKEN. Nunca escreva os dois neste arquivo. */
var REPO = 'SuanEden/tjes-base-conhecimento';
var BRANCH = 'main';
var FILES = { biblioteca: 'biblioteca-tjes.json', textos: 'textos-extensao.json', unidades: 'unidades.json' };
var MAX_TRIES = 8, BLOCK_SECONDS = 900;

function doGet() { return reply({ ok: true, servico: 'publicar' }); }

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var body = JSON.parse(e.postData.contents);
    checkPassword(body.senha);
    return reply(publish(body.arquivos || {}));
  } catch (error) {
    return reply({ ok: false, erro: String(error.message || error) });
  } finally {
    lock.releaseLock();
  }
}

function reply(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

function checkPassword(given) {
  var saved = PropertiesService.getScriptProperties().getProperty('SENHA');
  if (!saved || saved.length < 8) throw new Error('Configure a propriedade SENHA com pelo menos 8 caracteres.');
  var cache = CacheService.getScriptCache(), tries = Number(cache.get('erros') || 0);
  if (tries >= MAX_TRIES) throw new Error('Muitas senhas erradas. Aguarde 15 minutos.');
  if (given !== saved) {
    cache.put('erros', String(tries + 1), BLOCK_SECONDS);
    throw new Error('Senha incorreta.');
  }
}

function github(path, method, payload) {
  var token = PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN');
  if (!token) throw new Error('Configure a propriedade GITHUB_TOKEN.');
  var response = UrlFetchApp.fetch('https://api.github.com/repos/' + REPO + path, {
    method: method || 'get',
    contentType: 'application/json',
    payload: payload ? JSON.stringify(payload) : undefined,
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' },
    muteHttpExceptions: true
  });
  var code = response.getResponseCode();
  if (code >= 300) throw new Error('O GitHub recusou (' + code + '). Confira o token e a permissão dele.');
  return JSON.parse(response.getContentText());
}

function need(condition, message) { if (!condition) throw new Error(message); }

function check(name, data) {
  if (name === 'biblioteca') {
    need(data.version === 1 && Array.isArray(data.records) && data.records.length > 0 && data.records.length <= 10000, 'Base de conhecimento inválida.');
    var ids = {};
    data.records.forEach(function (r) {
      need(r && /^[A-Z0-9_-]{2,32}$/i.test(r.id) && !ids[r.id.toUpperCase()] && typeof r.text === 'string' && r.text.length <= 100000, 'Conhecimento inválido: ' + (r && r.id));
      ids[r.id.toUpperCase()] = true;
    });
  } else if (name === 'textos') {
    need(Array.isArray(data.grupos) && data.grupos.length > 0 && data.grupos.every(function (g) { return typeof g.titulo === 'string' && Array.isArray(g.itens); }), 'Textos inválidos.');
  } else {
    need(Array.isArray(data.locais) && data.locais.length > 0 && data.locais.every(function (l) { return l.comarca && l.local && Array.isArray(l.unidades); }), 'Endereços inválidos.');
  }
}

function publish(files) {
  var names = Object.keys(files);
  need(names.length && names.every(function (n) { return FILES.hasOwnProperty(n); }), 'Nada para publicar.');
  var head = github('/git/ref/heads/' + BRANCH).object.sha;
  var tree = github('/git/commits/' + head).tree.sha;
  var current = {};
  github('/git/trees/' + tree).tree.forEach(function (item) { current[item.path] = item.sha; });

  // primeiro confere tudo; só depois grava
  var parsed = {};
  for (var i = 0; i < names.length; i++) {
    var name = names[i], file = files[name];
    if (current[FILES[name]] !== file.base) return { ok: false, conflito: true, erro: 'O site mudou depois que você começou a editar.' };
    parsed[name] = JSON.parse(file.conteudo);
    check(name, parsed[name]);
  }

  var entries = [], shas = {};
  var add = function (path, content) {
    var sha = github('/git/blobs', 'post', { content: content, encoding: 'utf-8' }).sha;
    entries.push({ path: path, mode: '100644', type: 'blob', sha: sha });
    return sha;
  };
  names.forEach(function (name) { shas[name] = add(FILES[name], files[name].conteudo); });

  if (parsed.biblioteca) {
    var blob = github('/git/blobs/' + current['versao.json']);
    var manifest = JSON.parse(Utilities.newBlob(Utilities.base64Decode(blob.content.replace(/\n/g, ''))).getDataAsString('UTF-8'));
    manifest.contentVersion += 1;
    manifest.recordCount = parsed.biblioteca.records.length;
    manifest.sourceBlobSha = shas.biblioteca;
    manifest.publishedOn = new Date().toISOString().slice(0, 10);
    add('versao.json', JSON.stringify(manifest, null, 2) + '\n');
  }

  var newTree = github('/git/trees', 'post', { base_tree: tree, tree: entries }).sha;
  var commit = github('/git/commits', 'post', { message: 'Publicação pelo site: ' + names.join(', '), tree: newTree, parents: [head] }).sha;
  github('/git/refs/heads/' + BRANCH, 'patch', { sha: commit, force: false });
  return { ok: true, arquivos: shas };
}
