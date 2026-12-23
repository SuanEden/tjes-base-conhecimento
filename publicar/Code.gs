/* Guarda no Google Drive o que é publicado pelo site da Base de Conhecimento.
   TROQUE A SENHA ABAIXO (pelo menos 8 caracteres) antes de implantar. Não publique este arquivo com a senha. */
var SENHA = 'troque-esta-senha';

var FILES = { biblioteca: 'biblioteca-tjes.json', textos: 'textos-extensao.json', unidades: 'unidades.json' };
var SITE = 'https://raw.githubusercontent.com/SuanEden/tjes-base-conhecimento/main/';
var FOLDER = 'Base TJES - publicações';
var MAX_TRIES = 8, BLOCK_SECONDS = 900;

// Leitura: ?arquivo=textos devolve a última publicação (ou {"vazio":true})
function doGet(e) {
  var name = e && e.parameter && e.parameter.arquivo;
  if (!name) return reply({ ok: true, servico: 'publicar' });
  if (!FILES.hasOwnProperty(name)) return reply({ ok: false, erro: 'Arquivo desconhecido.' });
  var content = read(name);
  return content === null ? reply({ vazio: true }) : output(content);
}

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

function output(text) { return ContentService.createTextOutput(text).setMimeType(ContentService.MimeType.JSON); }
function reply(data) { return output(JSON.stringify(data)); }
function need(condition, message) { if (!condition) throw new Error(message); }

function checkPassword(given) {
  need(SENHA !== 'troque-esta-senha' && SENHA.length >= 8, 'Troque a senha no script (pelo menos 8 caracteres) e implante de novo.');
  var cache = CacheService.getScriptCache(), tries = Number(cache.get('erros') || 0);
  need(tries < MAX_TRIES, 'Muitas senhas erradas. Aguarde 15 minutos.');
  if (given !== SENHA) {
    cache.put('erros', String(tries + 1), BLOCK_SECONDS);
    throw new Error('Senha incorreta.');
  }
}

function saved(name) {
  var id = PropertiesService.getScriptProperties().getProperty('arquivo:' + name);
  return id ? DriveApp.getFileById(id) : null;
}

function read(name) {
  var file = saved(name);
  return file ? file.getBlob().getDataAsString('UTF-8') : null;
}

// mesma identificação que o site calcula para saber se houve mudança
function sha(content) {
  var bytes = Utilities.newBlob(content).getBytes();
  var header = Utilities.newBlob('blob ' + bytes.length + '\u0000').getBytes();
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_1, header.concat(bytes))
    .map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}

function current(name) {
  var content = read(name);
  if (content !== null) return content;
  var response = UrlFetchApp.fetch(SITE + FILES[name], { muteHttpExceptions: true });
  need(response.getResponseCode() === 200, 'Não consegui ler o site. Tente de novo.');
  return response.getContentText('UTF-8');
}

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

function folder() {
  var found = DriveApp.getFoldersByName(FOLDER);
  return found.hasNext() ? found.next() : DriveApp.createFolder(FOLDER);
}

function publish(files) {
  var names = Object.keys(files);
  need(names.length && names.every(function (n) { return FILES.hasOwnProperty(n); }), 'Nada para publicar.');

  // primeiro confere tudo; só depois grava
  var before = {};
  for (var i = 0; i < names.length; i++) {
    var name = names[i];
    before[name] = current(name);
    if (sha(before[name]) !== files[name].base) return { ok: false, conflito: true, erro: 'O site mudou depois que você começou a editar.' };
    check(name, JSON.parse(files[name].conteudo));
  }

  var shas = {}, stamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
  names.forEach(function (name) {
    var target = folder(), file = saved(name);
    // cópia da versão anterior, para desfazer
    target.createFile(stamp + ' ' + FILES[name], before[name], 'application/json');
    if (file) file.setContent(files[name].conteudo);
    else PropertiesService.getScriptProperties().setProperty('arquivo:' + name, target.createFile(FILES[name], files[name].conteudo, 'application/json').getId());
    shas[name] = sha(files[name].conteudo);
  });
  return { ok: true, arquivos: shas };
}
