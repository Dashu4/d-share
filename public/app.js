'use strict';

const shareCopy = {
  en: {
    title: 'D share',
    lead: 'Open this page on both devices, then choose who to send to.',
    devices: 'Available devices', thisDevice: 'This device: {name}',
    looking: 'Looking for devices…', none: 'Open Direct Share on another device on this network.',
    busyPeer: '{name} is busy', choosePeer: 'Connect to {name}', peerLeft: 'That device is busy or has left. Try again.',
    computer: 'Computer {code}', phone: 'Phone {code}', tablet: 'Tablet {code}', browser: 'Browser {code}',
    lanHttp: 'Files are encrypted in transit. On this HTTP page, device identity cannot be verified. Use it on a network you trust.',
    lanOnly: 'Open the same Direct Share address on both devices from the local network.',
    create: 'Create invitation', join: 'Join transfer', disconnect: 'Disconnect',
    inviteLabel: 'One-time invitation link', copy: 'Copy link', copied: 'Invitation copied.',
    copyManually: 'Select and copy the invitation link.',
    https: 'Open this page at a trusted HTTPS address to use invitation links.',
    unsupported: 'This browser does not support direct file transfers. Try a current browser.',
    inviteReady: 'Send this link privately to the other device. It expires in five minutes.',
    inviteReceived: 'Join this invitation to connect to the other browser.',
    expired: 'This invitation expired or has already been used. Ask for a new link.',
    busy: 'Too many invitations are open. Wait for an invitation to expire and try again.',
    connecting: 'Looking for a direct path between devices…',
    connected: 'Direct encrypted connection active.', connectedTo: 'Connected to {name}.',
    noPath: 'A direct connection could not be established. Check that both devices are on the same network and can reach each other.',
    closed: 'Connection closed.',
    offline: 'Could not reach Direct Share to finish pairing. Try again.',
    protocol: 'The transfer was interrupted. Reconnect to try again.',
    sendTitle: 'Send files', receiveTitle: 'Incoming transfer', choose: 'Choose or drop files (up to 32)', send: 'Send',
    batchName: '{count} files', selectionLimit: 'Choose up to {limit} files per transfer.',
    selectedSummary: '{count} selected · {size}',
    accept: 'Accept', decline: 'Decline', download: 'Download {name}',
    awaiting: 'Waiting for the other device to accept…', finishing: 'Waiting for the other device to finish saving…',
    sent: 'Received by the other device.', declined: 'The other device declined the transfer.',
    saved: 'Transfer saved.', ready: 'Transfer received and ready to download.', clearDownloads: 'Clear downloads',
    downloadFirst: 'Clear the previous downloads when you are done saving them.',
    tooLarge: 'To receive more than {limit}, open D share at a trusted HTTPS address in a browser with disk storage.',
    saveError: 'Could not open the destination file. Choose another location and try again.',
    progress: '{bytes} of {total} · {rate}/s',
  },
  'pt-BR': {
    title: 'Compartilhamento direto',
    lead: 'Abra esta página nos dois dispositivos e escolha para quem enviar.',
    devices: 'Dispositivos disponíveis', thisDevice: 'Este dispositivo: {name}',
    looking: 'Buscando dispositivos…', none: 'Abra o compartilhamento direto em outro dispositivo nesta rede.',
    busyPeer: '{name} está ocupado', choosePeer: 'Conectar a {name}', peerLeft: 'O dispositivo está ocupado ou saiu. Tente novamente.',
    computer: 'Computador {code}', phone: 'Celular {code}', tablet: 'Tablet {code}', browser: 'Navegador {code}',
    lanHttp: 'Os arquivos são criptografados em trânsito. Nesta página HTTP, não é possível verificar a identidade dos dispositivos. Use uma rede de confiança.',
    lanOnly: 'Abra o mesmo endereço do compartilhamento direto nos dois dispositivos da rede local.',
    create: 'Criar convite', join: 'Aceitar convite', disconnect: 'Desconectar',
    inviteLabel: 'Link de convite de uso único', copy: 'Copiar link', copied: 'Convite copiado.',
    copyManually: 'Selecione e copie o link de convite.',
    https: 'Abra esta página em um endereço HTTPS confiável para usar links de convite.',
    unsupported: 'Este navegador não aceita transferências diretas. Experimente um navegador atualizado.',
    inviteReady: 'Envie este link em particular para o outro dispositivo. O link expira em cinco minutos.',
    inviteReceived: 'Aceite este convite para se conectar ao outro navegador.',
    expired: 'Este convite expirou ou já foi usado. Peça um novo link.',
    busy: 'Há convites abertos demais. Aguarde até que um convite expire e tente novamente.',
    connecting: 'Buscando uma conexão direta entre os dispositivos…',
    connected: 'Conexão direta e criptografada ativa.', connectedTo: 'Conectado a {name}.',
    noPath: 'Não foi possível estabelecer uma conexão direta. Confira se os dispositivos estão na mesma rede e conseguem se comunicar.',
    closed: 'Conexão encerrada.',
    offline: 'Não foi possível acessar o Direct Share para concluir o pareamento. Tente novamente.',
    protocol: 'A transferência foi interrompida. Reconecte para tentar novamente.',
    sendTitle: 'Enviar arquivos', receiveTitle: 'Transferência a receber', choose: 'Escolher ou soltar arquivos (até 32)', send: 'Enviar',
    batchName: '{count} arquivos', selectionLimit: 'Escolha até {limit} arquivos por transferência.',
    selectedSummary: '{count} selecionado(s) · {size}',
    accept: 'Aceitar', decline: 'Recusar', download: 'Baixar {name}',
    awaiting: 'Aguardando a confirmação do outro dispositivo…', finishing: 'Aguardando o outro dispositivo terminar de salvar…',
    sent: 'Recebido pelo outro dispositivo.', declined: 'O outro dispositivo recusou a transferência.',
    saved: 'Transferência salva.', ready: 'Transferência recebida e pronta para baixar.', clearDownloads: 'Limpar downloads',
    downloadFirst: 'Limpe os downloads anteriores quando terminar de salvá-los.',
    tooLarge: 'Para receber mais de {limit}, abra o compartilhamento direto em um endereço HTTPS confiável, em um navegador com armazenamento em disco.',
    saveError: 'Não foi possível abrir o arquivo de destino. Escolha outro local e tente novamente.',
    progress: '{bytes} de {total} · {rate}/s',
  },
  ar: {
    title: 'المشاركة المباشرة',
    lead: 'افتح هذه الصفحة على الجهازين، ثم اختر الجهاز الذي تريد الإرسال إليه.',
    devices: 'الأجهزة المتاحة', thisDevice: 'هذا الجهاز: {name}',
    looking: 'جارٍ البحث عن أجهزة…', none: 'افتح المشاركة المباشرة على جهاز آخر على هذه الشبكة.',
    busyPeer: '{name} مشغول', choosePeer: 'الاتصال بـ {name}', peerLeft: 'ذلك الجهاز مشغول أو غادر. حاول مجددًا.',
    computer: 'حاسوب {code}', phone: 'هاتف {code}', tablet: 'جهاز لوحي {code}', browser: 'متصفح {code}',
    lanHttp: 'الملفات مشفّرة أثناء النقل. على صفحة HTTP هذه لا يمكن التحقق من هوية الأجهزة. استخدمها على شبكة تثق بها.',
    lanOnly: 'افتح عنوان المشاركة المباشرة نفسه على الجهازين من الشبكة المحلية.',
    create: 'إنشاء دعوة', join: 'قبول الدعوة', disconnect: 'قطع الاتصال',
    inviteLabel: 'رابط دعوة يُستخدم مرة واحدة', copy: 'نسخ الرابط', copied: 'تم نسخ الدعوة.',
    copyManually: 'حدّد رابط الدعوة وانسخه.',
    https: 'افتح هذه الصفحة على عنوان HTTPS موثوق لاستخدام روابط الدعوة.',
    unsupported: 'هذا المتصفح لا يدعم نقل الملفات المباشر. جرّب متصفحًا حديثًا.',
    inviteReady: 'أرسل هذا الرابط بشكل خاص إلى الجهاز الآخر. تنتهي صلاحيته بعد خمس دقائق.',
    inviteReceived: 'اقبل هذه الدعوة للاتصال بالمتصفح الآخر.',
    expired: 'انتهت صلاحية هذه الدعوة أو سبق استخدامها. اطلب رابطًا جديدًا.',
    busy: 'هناك دعوات مفتوحة كثيرة. انتظر حتى تنتهي صلاحية إحداها ثم حاول مجددًا.',
    connecting: 'جارٍ البحث عن مسار مباشر بين الجهازين…',
    connected: 'الاتصال المباشر المشفّر يعمل.', connectedTo: 'متصل بـ {name}.',
    noPath: 'تعذّر إنشاء اتصال مباشر. تأكد أن الجهازين على الشبكة نفسها ويستطيع كل منهما الوصول إلى الآخر.',
    closed: 'أُغلق الاتصال.',
    offline: 'تعذّر الوصول إلى Direct Share لإكمال الإقران. حاول مجددًا.',
    protocol: 'انقطع النقل. أعد الاتصال للمحاولة مجددًا.',
    sendTitle: 'إرسال ملفات', receiveTitle: 'نقل وارد', choose: 'اختر أو أسقط ملفات (حتى 32)', send: 'إرسال',
    batchName: 'عدد الملفات: {count}', selectionLimit: 'اختر ما يصل إلى {limit} ملفًا لكل عملية نقل.',
    selectedSummary: 'المحدد: {count} · {size}',
    accept: 'قبول', decline: 'رفض', download: 'تنزيل {name}',
    awaiting: 'بانتظار قبول الجهاز الآخر…', finishing: 'بانتظار انتهاء الجهاز الآخر من الحفظ…',
    sent: 'اكتمل الاستلام على الجهاز الآخر.', declined: 'رفض الجهاز الآخر عملية النقل.',
    saved: 'تم الحفظ.', ready: 'المحتوى المستلَم جاهز للتنزيل.', clearDownloads: 'مسح قائمة التنزيلات',
    downloadFirst: 'امسح قائمة التنزيلات السابقة بعد الانتهاء من الحفظ.',
    tooLarge: 'لاستقبال أكثر من {limit}، افتح المشاركة المباشرة عبر عنوان HTTPS موثوق في متصفح يتيح التخزين على القرص.',
    saveError: 'تعذّر فتح الملف الوجهة. اختر موقعًا آخر وحاول مجددًا.',
    progress: '{bytes} من {total} · {rate}/ث',
  },
};

const channelName = 'homedroid-direct-share-v1';
const chunkBytes = 64 * 1024;
const queueBytes = 2 * 1024 * 1024;
const creditStep = 1024 * 1024;
const creditWindow = 4 * creditStep;
const memoryLimit = 10 * 1024 * 1024 * 1024;
const maxFiles = 32;
const invitationPattern = /^#join=([a-f0-9]{32})\.([a-f0-9]{64})$/;

function safeFileName(name) {
  const cleaned = name.replace(/[\x00-\x1f\x7f/\\:*?"<>|\u202a-\u202e\u2066-\u2069]/g, '_').trim().replace(/[. ]+$/, '');
  return cleaned.slice(0, 240) || 'file';
}

function validFileOffer(message) {
  return message && typeof message.name === 'string' && message.name.length > 0 && message.name.length <= 240 &&
    Number.isSafeInteger(message.size) && message.size >= 0;
}

function memorySink() {
  const parts = [];
  return {
    write: part => parts.push(part),
    finish: () => new Blob(parts, { type: 'application/octet-stream' }),
    abort: () => { parts.length = 0; },
  };
}

function batchSink(entries, open, remove = async () => {}) {
  const files = [];
  let writer;
  async function advance(index) {
    while (files.length < index) {
      writer ||= await open(files.length);
      files.push(await writer.finish());
      writer = null;
    }
  }
  return {
    async write(part, index) {
      await advance(index);
      writer ||= await open(index);
      await writer.write(part);
    },
    async finish() {
      await advance(entries.length);
      return { files, remove };
    },
    async abort() {
      try { await writer?.abort(); } finally { await remove(); }
    },
  };
}

async function workerWriter(directory, name) {
  const worker = new Worker('/share/app.js');
  let pending;
  const call = (type, fields = {}, transfer = []) => new Promise((resolve, reject) => {
    pending = { resolve, reject };
    worker.postMessage({ type, ...fields }, transfer);
  });
  worker.onmessage = ({ data }) => data ? pending.reject(new Error(data)) : pending.resolve();
  worker.onerror = () => pending.reject(new Error('Storage worker failed'));
  try { await call('open', { directory, name }); }
  catch (e) { worker.terminate(); throw e; }
  return {
    write: data => call('write', { data }, [data]),
    async close() { try { await call('close'); } finally { worker.terminate(); } },
    abort: () => worker.terminate(),
  };
}

async function diskSink(entries) {
  const root = await navigator.storage.getDirectory();
  const area = await root.getDirectoryHandle('homedroid-direct-share', { create: true });
  const now = Date.now();
  for await (const name of area.keys()) {
    if (/^\d+-/.test(name) && now - Number(name.split('-')[0]) > 7 * 24 * 3600_000) {
      await area.removeEntry(name, { recursive: true }).catch(() => {});
    }
  }
  const dirName = `${now}-${crypto.randomUUID()}`;
  const directory = await area.getDirectoryHandle(dirName, { create: true });
  const remove = () => area.removeEntry(dirName, { recursive: true }).catch(() => {});
  return batchSink(entries, async index => {
    const name = String(index);
    const handle = await directory.getFileHandle(name, { create: true });
    const writer = handle.createWritable
      ? await handle.createWritable()
      : await workerWriter(dirName, name);
    return {
      write: data => writer.write(data),
      async finish() {
        await writer.close();
        return handle.getFile();
      },
      abort: () => writer.abort(),
    };
  }, remove);
}

function storageWorker() {
  let handle;
  let offset = 0;
  self.onmessage = async ({ data: { type, directory, name, data } }) => {
    try {
      if (type === 'open') {
        const root = await navigator.storage.getDirectory();
        const area = await root.getDirectoryHandle('homedroid-direct-share');
        const dir = await area.getDirectoryHandle(directory);
        const file = await dir.getFileHandle(name);
        handle = await file.createSyncAccessHandle();
      } else if (type === 'write') {
        const written = handle.write(data, { at: offset });
        if (written !== data.byteLength) throw new Error('Incomplete disk write');
        offset += written;
      } else if (type === 'close') {
        await handle.flush();
        await handle.close();
      }
      self.postMessage(null);
    } catch (e) { self.postMessage(e.name || 'StorageError'); }
  };
}

class FilePipe {
  constructor(channel, maxMessageSize, notify) {
    if (channel.label !== channelName || !channel.ordered || channel.maxRetransmits != null || channel.maxPacketLifeTime != null) {
      throw new Error('Invalid file channel');
    }
    this.channel = channel;
    this.chunkSize = Math.min(chunkBytes, maxMessageSize > 0 ? maxMessageSize : chunkBytes);
    this.notify = notify;
    this.nextId = 0;
    this.lastIncomingId = 0;
    this.pending = Promise.resolve();
    this.queuedBytes = 0;
    this.queuedControls = 0;
    this.closed = false;
    channel.binaryType = 'arraybuffer';
    channel.bufferedAmountLowThreshold = queueBytes / 2;
    channel.addEventListener('bufferedamountlow', () => this.wake?.());
    channel.addEventListener('message', e => this.enqueue(e.data));
    channel.addEventListener('error', () => this.close('protocol'));
    channel.addEventListener('close', () => this.close());
  }

  control(type, file, extra = {}) {
    this.channel.send(JSON.stringify({ type, id: file.id, ...extra }));
  }

  enqueue(data) {
    if (this.closed) return;
    const bytes = data instanceof ArrayBuffer ? data.byteLength : 0;
    this.queuedBytes += bytes;
    if (!bytes) this.queuedControls++;
    if (this.queuedBytes > creditWindow || this.queuedControls > 64) return this.close('protocol');
    this.pending = this.pending.then(async () => {
      if (!this.closed) await this.receive(data);
    }).catch(() => this.close('protocol')).finally(() => {
      this.queuedBytes -= bytes;
      if (!bytes) this.queuedControls--;
    });
  }

  async receive(data) {
    const incoming = this.incoming;
    if (data instanceof ArrayBuffer) {
      const bytes = data.byteLength;
      if (!incoming?.sink || !bytes || bytes > chunkBytes ||
          incoming.bytes + bytes > incoming.credit + creditWindow) throw new Error('Invalid file data');
      while (incoming.entries[incoming.index]?.size === incoming.entryBytes) {
        incoming.index++;
        incoming.entryBytes = 0;
      }
      const entry = incoming.entries[incoming.index];
      if (!entry || incoming.entryBytes + bytes > entry.size) throw new Error('Invalid file data');
      await incoming.sink.write(data, incoming.index);
      if (this.closed) return;
      incoming.bytes += bytes;
      incoming.entryBytes += bytes;
      if (incoming.bytes - incoming.credit >= creditStep) {
        incoming.credit = incoming.bytes;
        this.control('flow', incoming, { bytes: incoming.credit });
      }
      this.notify('progress');
      return;
    }
    if (typeof data !== 'string' || data.length > 64 * 1024) throw new Error('Invalid file control');
    const message = JSON.parse(data);
    const outgoing = this.outgoing;
    if (['file', 'batch'].includes(message?.type) && !incoming && message.id === this.lastIncomingId + 1) {
      const offered = message.type === 'file' ? [message] : message.entries;
      if (!Array.isArray(offered) || !offered.length || offered.length > maxFiles || !offered.every(validFileOffer)) {
        throw new Error('Invalid file offer');
      }
      const entries = offered.map(({ name, size }) => ({ name: safeFileName(name), size }));
      const size = entries.reduce((total, entry) => total + entry.size, 0);
      if (!Number.isSafeInteger(size)) throw new Error('Invalid transfer size');
      this.lastIncomingId = message.id;
      this.incoming = { id: message.id, entries, name: entries[0].name, size, bytes: 0, credit: 0, index: 0, entryBytes: 0 };
      this.notify('offer', this.incoming);
    } else if (message?.type === 'done' && incoming?.sink && message.id === incoming.id && incoming.bytes === incoming.size) {
      const blob = await incoming.sink.finish();
      if (this.closed) return;
      this.control('ack', incoming);
      this.incoming = null;
      this.notify('received', incoming, blob);
    } else if (outgoing && message?.id === outgoing.id) {
      this.receiveReply(message, outgoing);
    } else {
      throw new Error('Unexpected file control');
    }
  }

  receiveReply(message, file) {
    switch (message.type) {
      case 'accept':
        if (file.state !== 'awaiting') break;
        file.state = 'sending';
        file.start = performance.now();
        this.notify('progress');
        this.pump(file).catch(() => this.close('protocol'));
        return;
      case 'flow':
        if (file.state === 'awaiting' || !Number.isSafeInteger(message.bytes) || message.bytes <= file.credit || message.bytes > file.bytes) break;
        file.credit = message.bytes;
        this.wake?.();
        return;
      case 'decline':
        if (file.state !== 'awaiting') break;
        return this.finishOutgoing('declined');
      case 'ack':
        if (file.state !== 'finishing') break;
        return this.finishOutgoing('sent');
    }
    throw new Error('Unexpected file reply');
  }

  send(selected) {
    if (this.closed || this.outgoing) return Promise.resolve('protocol');
    const sources = Array.isArray(selected) ? selected : [selected];
    const entries = sources.map(source => ({ name: safeFileName(source.name), size: source.size }));
    const size = entries.reduce((total, entry) => total + entry.size, 0);
    if (!entries.length || entries.length > maxFiles || !Number.isSafeInteger(size)) return Promise.resolve('protocol');
    const file = this.outgoing = { id: ++this.nextId, sources, entries, name: entries[0].name, size, bytes: 0, credit: 0, state: 'awaiting' };
    const done = new Promise(resolve => { file.resolve = resolve; });
    try {
      if (entries.length === 1) this.control('file', file, entries[0]);
      else this.control('batch', file, { entries });
      this.notify('progress');
    } catch {
      this.close('protocol');
    }
    return done;
  }

  async pump(file) {
    for (const source of file.sources) {
      let offset = 0;
      while (!this.closed && offset < source.size) {
        const end = Math.min(offset + this.chunkSize, source.size);
        const bytes = end - offset;
        if (this.channel.bufferedAmount > queueBytes || file.bytes + bytes > file.credit + creditWindow) {
          await new Promise(resolve => { this.wake = resolve; });
          this.wake = null;
          continue;
        }
        const data = await source.slice(offset, end).arrayBuffer();
        if (this.closed) return;
        if (data.byteLength !== bytes) throw new Error('File changed during transfer');
        this.channel.send(data);
        offset = end;
        file.bytes += bytes;
        this.notify('progress');
      }
    }
    if (this.closed) return;
    file.state = 'finishing';
    this.control('done', file);
    this.notify('progress');
  }

  accept(file, sink) {
    if (this.closed || this.incoming !== file || file.sink) return false;
    file.sink = sink;
    file.start = performance.now();
    try { this.control('accept', file); } catch { this.close('protocol'); return false; }
    this.notify('progress');
    return true;
  }

  decline(file) {
    if (this.closed || this.incoming !== file || file.sink) return;
    try { this.control('decline', file); } catch { this.close('protocol'); return; }
    this.incoming = null;
    this.notify('progress');
  }

  finishOutgoing(result) {
    const file = this.outgoing;
    this.outgoing = null;
    file?.resolve(result);
    this.notify('progress');
  }

  close(reason = 'closed') {
    if (this.closed) return;
    this.closed = true;
    this.wake?.();
    const file = this.incoming;
    this.incoming = null;
    if (file?.sink) this.pending.then(() => file.sink.abort()).catch(() => {});
    this.finishOutgoing(reason);
    this.channel.close();
    this.notify('closed', reason);
  }
}

async function gatheredDescription(peer, description) {
  await peer.setLocalDescription(description);
  if (peer.iceGatheringState !== 'complete') await new Promise((resolve, reject) => {
    const timer = setTimeout(() => finish(new Error('noPath')), 12000);
    const onChange = () => {
      if (peer.iceGatheringState === 'complete') finish();
      else if (peer.signalingState === 'closed') finish(new Error('closed'));
    };
    function finish(error) {
      clearTimeout(timer);
      peer.removeEventListener('icegatheringstatechange', onChange);
      peer.removeEventListener('signalingstatechange', onChange);
      if (error) reject(error); else resolve();
    }
    peer.addEventListener('icegatheringstatechange', onChange);
    peer.addEventListener('signalingstatechange', onChange);
    onChange();
  });
  return peer.localDescription.toJSON();
}

async function signalRequest(action, body = {}, { keepalive = false, signal } = {}) {
  let response;
  try {
    response = await fetch('/api/direct-share/' + action, {
      method: 'POST',
      credentials: 'omit',
      cache: 'no-store',
      keepalive,
      signal,
      headers: { 'Content-Type': 'application/json', 'X-Homedroid-Request': '1' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('offline');
  }
  if (!response.ok) {
    throw new Error(({ 403: 'lanOnly', 404: 'expired', 409: 'expired', 429: 'busy' })[response.status] || 'offline');
  }
  return response.json();
}

function directShare() {
  const locale = /^pt(?:-|$)/i.test(navigator.language) ? 'pt-BR' : /^ar(?:-|$)/i.test(navigator.language) ? 'ar' : 'en';
  const copy = (key, values = {}) => shareCopy[locale][key].replace(/\{(\w+)\}/g, (_, name) => values[name]);
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1, numberingSystem: 'latn' });
  const byId = id => document.getElementById(id);
  const show = (id, visible) => { byId(id).hidden = !visible; };
  const text = (id, value) => { byId(id).textContent = value; };
  const status = (key, error = false) => {
    text('status', key ? copy(key) : '');
    byId('status').classList.toggle('error', error);
  };
  const announce = (key, error = false, values) => {
    text('note', key ? copy(key, values) : '');
    byId('note').classList.toggle('sr-only', !error);
    byId('note').classList.toggle('error', error);
  };
  const formatBytes = bytes => {
    let unit = 0;
    while (bytes >= 1024 && unit < 4) { bytes /= 1024; unit++; }
    return `${number.format(bytes)} ${['B', 'KiB', 'MiB', 'GiB', 'TiB'][unit]}`;
  };

  document.documentElement.lang = locale;
  document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  document.title = copy('title');
  document.querySelectorAll('[data-copy]').forEach(node => { node.textContent = copy(node.dataset.copy); });

  if (!window.RTCPeerConnection) { status('unsupported', true); return; }

  let invited = invitationPattern.exec(location.hash);
  const hasFragment = location.hash.length > 0;
  if (hasFragment) history.replaceState(null, '', location.pathname);
  if (invited && !window.isSecureContext) { status('https', true); return; }
  if (hasFragment) status(invited ? 'inviteReceived' : 'expired', !invited);
  show('join', Boolean(invited));

  const useLobby = !invited;
  const agent = navigator.userAgent;
  const kind = /iPad|Tablet/i.test(agent) || /Android/i.test(agent) && !/Mobile/i.test(agent) ? 'tablet' :
    /Android|iPhone|Mobile/i.test(agent) ? 'phone' : /Macintosh|Windows|Linux|CrOS/i.test(agent) ? 'computer' : 'browser';
  const detectLocalDeviceName = () => {
    try {
      if (window.DShareNative && typeof window.DShareNative.getDeviceName === 'function') {
        const n = String(window.DShareNative.getDeviceName() || '').trim();
        if (n) return n;
      }
    } catch {}
    if (/iPhone/i.test(agent)) return 'iPhone';
    if (/iPad/i.test(agent)) return 'iPad';
    if (/Android/i.test(agent)) {
      const m = /Android [^;]+;\s*([^)]+?)(?:\s+Build\/|\))/i.exec(agent);
      if (m && m[1] && m[1].trim() && m[1].trim() !== 'K') return m[1].trim().slice(0, 48);
      return 'Android Phone';
    }
    if (/Windows/i.test(agent)) return 'Windows PC';
    if (/Macintosh/i.test(agent)) return 'Mac';
    if (/CrOS/i.test(agent)) return 'Chromebook';
    if (/Linux/i.test(agent)) return 'Linux PC';
    return '';
  };
  const localDeviceName = detectLocalDeviceName();
  const deviceName = (id, type, customName) => customName || copy(type, { code: id.slice(0, 6).toUpperCase() });

  let lobby;
  let lobbyTimer;
  let lobbyStopped = false;
  let lobbyDenied = false;
  let pickingPeer = false;
  let previousPeers;
  let lastRoom;
  let lanPeers = [];
  let activeLanTarget = null;

  let session;
  let saveInProgress = false;
  let sendInProgress = false;
  let downloads;
  let scheduled = false;
  let outSummary;
  let inSummary;
  let pickedFiles = [];
  let quickFiles = [];
  let activeQuickToken = null;
  let quickBusy = false;

  // --- Windows Task Manager–style Throughput Monitor (60-second ring buffer) ---
  const GRAPH_POINTS = 60;
  const sendHistory = new Array(GRAPH_POINTS).fill(0);
  const recvHistory = new Array(GRAPH_POINTS).fill(0);
  let lastSendBytes = 0;
  let lastRecvBytes = 0;
  let deltaSendBytes = 0;
  let deltaRecvBytes = 0;
  let doneToastTimer = null;

  function showTransferComplete(label, totalBytes, elapsedMs) {
    const backdrop = byId('doneModalBackdrop');
    if (!backdrop) return;
    const secs = Math.max(0.05, elapsedMs / 1000);
    const bytesPerSec = totalBytes / secs;
    const speedStr = formatBitrate(bytesPerSec);
    const sizeStr = formatBytes(totalBytes);
    const timeStr = secs >= 60
      ? `${Math.floor(secs / 60)}m ${(secs % 60).toFixed(1)}s`
      : `${secs.toFixed(secs < 10 ? 2 : 1)} s`;
    text('doneModalTitle', 'Transfer Complete');
    text('doneModalFile', label || 'Files transferred');
    text('doneModalSize', sizeStr);
    text('doneModalSpeed', speedStr);
    text('doneModalTime', timeStr);
    backdrop.hidden = false;
    const okBtn = byId('doneModalOk');
    if (okBtn) {
      okBtn.onclick = () => { backdrop.hidden = true; };
      okBtn.focus();
    }
  }
  // Called by native Android when a direct LAN file or QR link finishes downloading
  window.onDShareReceived = (name, totalBytes, elapsedMs) => {
    addRecvBytes(totalBytes || 0);
    showTransferComplete(`Received: ${name || 'file'}`, Number(totalBytes) || 0, Number(elapsedMs) || 100);
  };

  const isAutoReceive = () => Boolean(byId('autoReceiveToggle')?.checked);

  function addSendBytes(n) { if (n > 0) deltaSendBytes += n; }
  function addRecvBytes(n) { if (n > 0) deltaRecvBytes += n; }

  function formatBitrate(bytesPerSec) {
    const bps = bytesPerSec * 8;
    if (bps >= 1e9) return `${(bps / 1e9).toFixed(1)} Gbps`;
    if (bps >= 1e6) return `${(bps / 1e6).toFixed(1)} Mbps`;
    if (bps >= 1e3) return `${(bps / 1e3).toFixed(1)} Kbps`;
    return `${Math.round(bps)} bps`;
  }

  function niceCeiling(maxBps) {
    const tiers = [100e3, 250e3, 500e3, 1e6, 2e6, 5e6, 10e6, 25e6, 50e6, 100e6, 250e6, 500e6, 1e9, 2.5e9];
    for (const t of tiers) if (maxBps <= t) return t;
    return Math.ceil(maxBps / 1e9) * 1e9;
  }

  function cssVar(name, fallback) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
  }

  function drawGraph(canvas, sendArr, recvArr, ceilingBps, showGrid) {
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);

    const gridCol = cssVar('--grid', '#e8c7d7');
    const sendCol = cssVar('--send', '#a62666');
    const sendFill = cssVar('--send-fill', 'rgba(186,56,118,0.22)');
    const recvCol = cssVar('--recv', '#9e3a6d');

    if (showGrid) {
      ctx.strokeStyle = gridCol;
      ctx.lineWidth = Math.max(1, dpr * 0.7);
      ctx.beginPath();
      for (let i = 1; i < 10; i++) {
        const x = (w * i) / 10;
        ctx.moveTo(x, 0); ctx.lineTo(x, h);
      }
      for (let j = 1; j < 5; j++) {
        const y = (h * j) / 5;
        ctx.moveTo(0, y); ctx.lineTo(w, y);
      }
      ctx.stroke();
    }

    const toY = bps => h - Math.min(1, Math.max(0, bps / ceilingBps)) * (h - 2 * dpr) - dpr;
    const stepX = w / (sendArr.length - 1);

    // Send area + solid stroke (Task Manager style)
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let i = 0; i < sendArr.length; i++) {
      ctx.lineTo(i * stepX, toY(sendArr[i]));
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = sendFill;
    ctx.fill();

    ctx.beginPath();
    for (let i = 0; i < sendArr.length; i++) {
      const x = i * stepX, y = toY(sendArr[i]);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = sendCol;
    ctx.lineWidth = Math.max(1.3, dpr * 1.6);
    ctx.setLineDash([]);
    ctx.stroke();

    // Receive dashed stroke (Task Manager style)
    ctx.beginPath();
    for (let i = 0; i < recvArr.length; i++) {
      const x = i * stepX, y = toY(recvArr[i]);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = recvCol;
    ctx.lineWidth = Math.max(1.2, dpr * 1.4);
    ctx.setLineDash([4 * dpr, 3 * dpr]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function tickThroughput() {
    const outPipe = session?.pipe?.outgoing;
    if (outPipe) {
      if (outPipe.bytes < lastSendBytes) lastSendBytes = 0;
      addSendBytes(outPipe.bytes - lastSendBytes);
      lastSendBytes = outPipe.bytes;
    } else {
      lastSendBytes = 0;
    }
    const inPipe = session?.pipe?.incoming;
    if (inPipe) {
      if (inPipe.bytes < lastRecvBytes) lastRecvBytes = 0;
      addRecvBytes(inPipe.bytes - lastRecvBytes);
      lastRecvBytes = inPipe.bytes;
    } else {
      lastRecvBytes = 0;
    }

    const sBps = deltaSendBytes * 8;
    const rBps = deltaRecvBytes * 8;
    deltaSendBytes = 0;
    deltaRecvBytes = 0;

    sendHistory.shift(); sendHistory.push(sBps);
    recvHistory.shift(); recvHistory.push(rBps);

    const maxSeen = Math.max(1, ...sendHistory, ...recvHistory);
    const ceiling = niceCeiling(maxSeen);

    const sTxt = formatBitrate(sBps / 8);
    const rTxt = formatBitrate(rBps / 8);
    if (byId('sendRateLabel')) text('sendRateLabel', sTxt);
    if (byId('recvRateLabel')) text('recvRateLabel', rTxt);
    if (byId('graphScale')) text('graphScale', formatBitrate(ceiling / 8));
    if (byId('sparkLabel')) text('sparkLabel', `S: ${sTxt}  R: ${rTxt}`);
    if (byId('infoMode')) text('infoMode', isAutoReceive() ? 'Auto-receive enabled' : 'Manual receive');
    if (byId('infoAddr')) text('infoAddr', location.host);
    if (byId('infoStatus')) {
      text('infoStatus', sBps > 0 ? 'Sending…' : rBps > 0 ? 'Receiving…' : session?.pipe ? 'Connected' : 'Idle');
    }

    drawGraph(byId('throughputCanvas'), sendHistory, recvHistory, ceiling, true);
    drawGraph(byId('sparkCanvas'), sendHistory.slice(-24), recvHistory.slice(-24), ceiling, false);
  }
  setInterval(tickThroughput, 1000);
  window.addEventListener('resize', () => tickThroughput());

  const savePicker = window.showSaveFilePicker;
  const diskAvailable = Boolean(navigator.storage?.getDirectory);
  const canSave = file => diskAvailable || (file.entries.length === 1 && savePicker) || file.size <= memoryLimit;
  const transferName = file => file.entries.length === 1 ? file.name : copy('batchName', { count: file.entries.length });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = String(reader.result || '');
        const comma = result.indexOf(',');
        resolve(comma === -1 ? result : result.slice(comma + 1));
      };
      reader.onerror = () => reject(new Error('Read failed'));
      reader.readAsDataURL(blob);
    });
  }

  async function saveBlobNatively(blob, name) {
    if (window.DShareNative && typeof window.DShareNative.saveReceivedFile === 'function') {
      const b64 = await blobToBase64(blob);
      return Boolean(window.DShareNative.saveReceivedFile(name, b64));
    }
    return false;
  }

  function triggerDownloadUrl(url) {
    const a = document.createElement('a');
    a.href = url;
    a.rel = 'noreferrer';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async function uploadQuickShare(filesToShare, label) {
    if (quickBusy || !filesToShare.length) return;
    if (filesToShare.length > maxFiles) {
      text('quickStatus', copy('selectionLimit', { limit: maxFiles }));
      byId('quickStatus').classList.add('error');
      return;
    }
    quickBusy = true;
    byId('quickStatus').classList.remove('error');
    text('quickStatus', `Preparing QR code for ${label}…`);
    try {
      if (activeQuickToken) {
        fetch(`/api/quick-share/${activeQuickToken}`, {
          method: 'DELETE',
          headers: { 'X-Homedroid-Request': '1' },
        }).catch(() => {});
        activeQuickToken = null;
      }
      const createRes = await fetch('/api/quick-share', {
        method: 'POST',
        headers: { 'X-Homedroid-Request': '1' },
      });
      if (!createRes.ok) throw new Error('Could not create quick share');
      const { token } = await createRes.json();
      activeQuickToken = token;

      const totalUploadBytes = filesToShare.reduce((s, f) => s + f.size, 0);
      const uploadStart = performance.now();
      for (let i = 0; i < filesToShare.length; i++) {
        const file = filesToShare[i];
        text('quickStatus', filesToShare.length > 1
          ? `Uploading ${i + 1}/${filesToShare.length}: ${file.name}…`
          : `Preparing ${file.name}…`);
        const putRes = await new Promise((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          let prevLoaded = 0;
          xhr.open('PUT', `/api/quick-share/${token}/file?name=${encodeURIComponent(file.name)}`);
          xhr.setRequestHeader('Content-Type', 'application/octet-stream');
          xhr.setRequestHeader('X-Homedroid-Request', '1');
          xhr.upload.onprogress = ev => {
            if (ev.lengthComputable && ev.loaded > prevLoaded) {
              addSendBytes(ev.loaded - prevLoaded);
              prevLoaded = ev.loaded;
            }
          };
          xhr.onload = () => resolve({ ok: xhr.status >= 200 && xhr.status < 300 });
          xhr.onerror = () => reject(new Error(`Failed to upload ${file.name}`));
          xhr.send(file);
        });
        if (!putRes.ok) throw new Error(`Failed to upload ${file.name}`);
      }

      const finRes = await fetch(`/api/quick-share/${token}/finish`, {
        method: 'POST',
        headers: { 'X-Homedroid-Request': '1' },
      });
      if (!finRes.ok) throw new Error('Could not finalize quick share');
      const data = await finRes.json();

      byId('qrImage').src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(data.qrSvg)}`;
      text('qrTitle', label);
      byId('qrUrl').value = data.url;
      byId('openQrUrl').href = data.url;
      show('qrPanel', true);
      text('quickStatus', 'Ready! Scan the QR code or open the link on another device.');
      showTransferComplete('QR Ready', totalUploadBytes, performance.now() - uploadStart);
    } catch (e) {
      byId('quickStatus').classList.add('error');
      text('quickStatus', e.message || 'Could not generate QR code.');
    } finally {
      quickBusy = false;
    }
  }

  function renderQuickFiles() {
    const list = byId('quickFileList');
    show('quickFileList', quickFiles.length > 0);
    show('quickActions', quickFiles.length > 0);
    if (!quickFiles.length) {
      list.replaceChildren();
      text('quickSummary', '');
      return;
    }
    const total = quickFiles.reduce((s, f) => s + f.size, 0);
    text('quickSummary', copy('selectedSummary', { count: quickFiles.length, size: formatBytes(total) }));
    list.replaceChildren(...quickFiles.map(file => {
      const li = document.createElement('li');
      li.className = 'file-item';
      const meta = document.createElement('div');
      meta.className = 'file-meta';
      const name = document.createElement('div');
      name.className = 'file-name';
      name.textContent = file.name;
      const size = document.createElement('div');
      size.className = 'file-size';
      size.textContent = formatBytes(file.size);
      meta.append(name, size);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'small primary';
      btn.textContent = 'QR & Link';
      btn.onclick = e => {
        e.stopPropagation();
        uploadQuickShare([file], file.name);
      };
      li.onclick = () => uploadQuickShare([file], file.name);
      li.append(meta, btn);
      return li;
    }));
  }

  function handleQuickSelection(fileList) {
    const incoming = Array.from(fileList || []);
    if (!incoming.length) return;
    quickFiles = incoming;
    renderQuickFiles();
    if (incoming.length === 1) {
      uploadQuickShare(incoming, incoming[0].name);
    } else if (incoming.length <= maxFiles) {
      uploadQuickShare(incoming, copy('batchName', { count: incoming.length }));
    } else {
      byId('quickStatus').classList.add('error');
      text('quickStatus', copy('selectionLimit', { limit: maxFiles }));
    }
  }

  function handleScannedUrl(rawValue) {
    const trimmed = String(rawValue || '').trim();
    if (!trimmed) return false;
    let parsed;
    try { parsed = new URL(trimmed, location.href); } catch { return false; }
    if (!/^https?:$/.test(parsed.protocol)) return false;
    if (/^\/d\/[0-9a-f]{32}(?:\/|$)/.test(parsed.pathname)) {
      text('scanStatus', 'Starting download…');
      byId('scanStatus').classList.remove('error');
      triggerDownloadUrl(parsed.href);
      return true;
    }
    return false;
  }

  function openReceivePanel() {
    const card = byId('scannerCard');
    show('scannerCard', true);
    card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  const setMeter = (barId, detailId, file, state) => {
    const bar = byId(barId);
    bar.max = Math.max(1, file.size);
    bar.value = file.size ? file.bytes : Number(state === 'sent' || state === 'ready' || state === 'saved');
    bar.setAttribute('aria-label', transferName(file));
    const rate = file.start ? file.bytes / Math.max(0.1, (performance.now() - file.start) / 1000) : 0;
    text(detailId, state ? copy(state) : copy('progress', { bytes: formatBytes(file.bytes), total: formatBytes(file.size), rate: formatBytes(rate) }));
  };

  function render() {
    scheduled = false;
    const pipe = session?.pipe;
    show('lobby', useLobby && !lobbyDenied && !session);
    show('lanHttp', Boolean(lobby) && !window.isSecureContext);
    show('create', window.isSecureContext && !session && (lobbyDenied || !useLobby && !invited));
    byId('peerList').querySelectorAll('button').forEach(button => {
      button.disabled = pickingPeer || button.dataset.busy === 'true';
    });
    const incoming = pipe?.incoming;
    const outgoing = pipe?.outgoing;
    show('transfers', Boolean(pipe || downloads || activeLanTarget));
    show('sendPanel', Boolean(pipe || activeLanTarget));
    show('incoming', Boolean(incoming || inSummary && (pipe || downloads)));
    show('outgoing', Boolean(outgoing || outSummary));
    show('downloadBlock', Boolean(downloads));
    byId('files').disabled = sendInProgress;
    const selectedCount = pickedFiles.length;
    if (byId('send')) byId('send').disabled = sendInProgress || !selectedCount || selectedCount > maxFiles;
    if (selectedCount > 0 && selectedCount <= maxFiles) {
      const totalSize = pickedFiles.reduce((sum, f) => sum + f.size, 0);
      text('selectionInfo', copy('selectedSummary', { count: selectedCount, size: formatBytes(totalSize) }));
    } else {
      text('selectionInfo', '');
    }
    if (outgoing || outSummary) {
      const file = outgoing || outSummary.file;
      text('outName', transferName(file));
      setMeter('outProgress', 'outDetail', file, outgoing ? (outgoing.state === 'sending' ? null : outgoing.state) : outSummary.state);
    }
    if (incoming || inSummary) {
      const file = incoming || inSummary.file;
      text('inName', transferName(file));
      const offered = incoming && !incoming.sink;
      show('inProgress', !offered);
      show('respond', Boolean(offered));
      show('inFiles', Boolean(offered && file.entries.length > 1));
      const tooLarge = !canSave(file);
      if (byId('accept')) byId('accept').disabled = saveInProgress || Boolean(downloads) || tooLarge;
      if (byId('decline')) byId('decline').disabled = saveInProgress;
      if (offered) text('inDetail', tooLarge ? copy('tooLarge', { limit: formatBytes(memoryLimit) }) : downloads ? copy('downloadFirst') : formatBytes(file.size));
      else setMeter('inProgress', 'inDetail', file, incoming ? null : inSummary.state);
    }
    if (byId('connPill')) {
      text('connPill', pipe || activeLanTarget ? 'Connected · Live' : 'LAN Ready');
    }
  }

  function redraw() {
    if (!scheduled) { scheduled = true; requestAnimationFrame(render); }
  }

  function stop(reason) {
    const current = session;
    session = null;
    activeLanTarget = null;
    if (current) {
      clearTimeout(current.timer);
      clearTimeout(current.disconnectTimer);
      current.controller.abort();
      if (current.identity && (current.lan || !current.pipe)) {
        lastRoom = current.identity.room;
        signalRequest('leave', current.identity, { keepalive: true }).catch(() => {});
      }
      current.pipe?.close();
      current.peer?.close();
    }
    show('invitation', false);
    show('disconnect', false);
    show('join', false);
    byId('inviteLink').value = '';
    byId('create').disabled = false;
    if (reason) status(reason, reason !== 'closed');
    redraw();
  }

  function setupPeer(current) {
    const peer = current.peer = new RTCPeerConnection({ iceServers: [] });
    const fail = key => { if (session === current) stop(key); };
    peer.addEventListener('connectionstatechange', () => {
      clearTimeout(current.disconnectTimer);
      if (peer.connectionState === 'failed') fail(current.pipe ? 'protocol' : 'noPath');
      if (peer.connectionState === 'disconnected') current.disconnectTimer = setTimeout(() => fail('protocol'), 20000);
    });
    const addChannel = channel => {
      if (current.channel) { channel.close(); return; }
      current.channel = channel;
      channel.addEventListener('error', () => { if (!current.pipe) fail('noPath'); });
      channel.addEventListener('close', () => { if (!current.pipe) fail('noPath'); });
      const open = () => {
        if (session !== current) return;
        try {
          current.pipe = new FilePipe(channel, peer.sctp?.maxMessageSize, (event, file, result) => {
            if (session !== current) return;
            if (event === 'closed') return stop(file);
            if (event === 'offer') {
              inSummary = null;
              byId('inFiles').replaceChildren(...file.entries.map(entry => {
                const item = document.createElement('li');
                item.textContent = `${entry.name} · ${formatBytes(entry.size)}`;
                return item;
              }));
              if (isAutoReceive() && !saveInProgress && !downloads && canSave(file)) {
                setTimeout(() => acceptIncoming(current.pipe, file, true), 0);
              }
            }
            if (event === 'received') {
              inSummary = { file, state: result ? 'ready' : 'saved' };
              const recvElapsed = file.start ? (performance.now() - file.start) : 100;
              showTransferComplete(`Received: ${transferName(file)}`, file.size, recvElapsed);
              if (result) {
                const isNativeAndroid = Boolean(window.DShareNative && typeof window.DShareNative.saveReceivedFile === 'function');
                if (isNativeAndroid) {
                  Promise.all(result.files.map((blob, index) => saveBlobNatively(blob, file.entries[index].name)))
                    .then(() => {
                      result.remove?.();
                      inSummary = { file, state: 'saved' };
                      announce('saved');
                      redraw();
                    })
                    .catch(() => {
                      announce('saveError', true);
                      redraw();
                    });
                } else {
                  const urls = result.files.map(blob => URL.createObjectURL(blob));
                  downloads = { urls, remove: result.remove };
                  byId('downloadList').replaceChildren(...urls.map((url, index) => {
                    const name = file.entries[index].name;
                    const link = document.createElement('a');
                    link.className = 'button primary';
                    link.href = url;
                    link.download = name;
                    link.textContent = copy('download', { name });
                    return link;
                  }));
                  urls.forEach((url, index) => {
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = file.entries[index].name;
                    document.body.appendChild(a);
                    a.click();
                    a.remove();
                  });
                }
              }
              announce(inSummary.state);
            }
            redraw();
          });
        } catch { fail('noPath'); return; }
        clearTimeout(current.timer);
        show('invitation', false);
        byId('inviteLink').value = '';
        announce();
        if (current.other) {
          const name = deviceName(current.other.id, current.other.kind, current.other.name);
          text('status', copy('connectedTo', { name }));
        } else status('connected');
        redraw();
      };
      if (channel.readyState === 'open') open();
      else channel.addEventListener('open', open, { once: true });
    };
    if (current.host) addChannel(peer.createDataChannel(channelName, { ordered: true }));
    else peer.addEventListener('datachannel', e => addChannel(e.channel));
    return peer;
  }

  function renderPeers(peers) {
    const combined = [
      ...peers.map(p => ({ ...p, isLan: false })),
      ...lanPeers.map(p => ({ id: p.id, kind: p.kind || 'phone', name: p.name || '', ip: p.ip, port: p.port || 8800, busy: false, isLan: true })),
    ];
    const note = combined.length ? '' : copy('none');
    if (byId('discoveryStatus').textContent !== note) text('discoveryStatus', note);
    const signature = JSON.stringify(combined);
    if (signature === previousPeers) return;
    previousPeers = signature;
    const buttons = combined.map(peer => {
      const label = deviceName(peer.id, peer.kind, peer.name);
      const name = peer.isLan ? `${label} · ${peer.ip}` : label;
      const isPcViewingPhone = (kind === 'computer' || kind === 'browser') && (peer.kind === 'phone' || peer.kind === 'tablet');
      const button = document.createElement('button');
      button.type = 'button';
      if (isPcViewingPhone && !peer.busy) {
        button.className = 'peer-phone-highlight';
        button.textContent = `Accept incoming file from "${label}"`;
      } else {
        button.textContent = name;
      }
      button.setAttribute('aria-label', copy(peer.busy ? 'busyPeer' : 'choosePeer', { name }));
      button.dataset.busy = String(peer.busy);
      button.disabled = peer.busy || pickingPeer;
      button.onclick = async () => {
        if (isPcViewingPhone && byId('autoReceiveToggle')) {
          byId('autoReceiveToggle').checked = true;
        }
        if (peer.isLan) {
          activeLanTarget = peer;
          show('disconnect', true);
          text('status', copy('connectedTo', { name }));
          redraw();
          return;
        }
        if (!lobby || session || pickingPeer) return;
        pickingPeer = true;
        redraw();
        try {
          const connection = await signalRequest('connect', { ...lobby, peer: peer.id });
          if (!lobbyStopped) pair(connection.host, connection);
        } catch (e) {
          const reason = e.message === 'expired' ? 'peerLeft' : e.message;
          status(Object.hasOwn(shareCopy[locale], reason) ? reason : 'offline', true);
        } finally {
          pickingPeer = false;
          redraw();
        }
      };
      return button;
    });
    byId('peerList').replaceChildren(...buttons);
    if (byId('peerCountBadge')) text('peerCountBadge', String(combined.length));
  }

  async function refreshLobby() {
    if (lobbyStopped) return;
    try {
      // Also discover nearby D share Android phones over LAN UDP beacons
      try {
        const lpRes = await fetch('/api/lan-peers', { cache: 'no-store' });
        if (lpRes.ok) {
          const lpData = await lpRes.json();
          if (Array.isArray(lpData.peers)) lanPeers = lpData.peers;
        }
      } catch {}
      if (!lobby && session) return;
      if (!lobby) {
        const enterBody = localDeviceName ? { kind, name: localDeviceName } : { kind };
        const identity = await signalRequest('enter', enterBody);
        if (lobbyStopped) {
          signalRequest('depart', identity, { keepalive: true }).catch(() => {});
          return;
        }
        lobby = identity;
        text('deviceName', copy('thisDevice', { name: deviceName(lobby.device, kind, localDeviceName) }));
      }
      const result = await signalRequest('devices', lobby);
      if (lobbyStopped) return;
      renderPeers(result.peers);
      if (!session && result.connection && result.connection.room !== lastRoom) {
        pair(result.connection.host, result.connection);
      }
    } catch (e) {
      if (e.message === 'lanOnly') {
        lobbyDenied = true;
        status('lanOnly', true);
      } else if (e.message === 'expired') {
        lobby = null;
        if (!session) renderPeers([]);
      } else if (!session) {
        renderPeers([]);
        text('discoveryStatus', copy('offline'));
      }
    } finally {
      redraw();
      if (!lobbyStopped && !lobbyDenied) lobbyTimer = setTimeout(refreshLobby, 1600);
    }
  }

  async function pair(host, connection) {
    if (session) return;
    const current = session = { host, lan: Boolean(connection), other: connection?.peer, controller: new AbortController() };
    const request = (action, body) => signalRequest(action, body, { signal: current.controller.signal });
    const startDeadline = () => {
      current.timer = setTimeout(() => { if (session === current && !current.pipe) stop('noPath'); }, 45000);
    };
    byId('create').disabled = true;
    show('join', false);
    show('create', false);
    show('disconnect', true);
    status('connecting');
    redraw();
    try {
      if (connection) {
        current.identity = { room: connection.room, token: connection.token };
        startDeadline();
      } else if (host) {
        const { room, token, invite } = await request('create');
        current.identity = { room, token };
        if (session !== current) return;
        byId('inviteLink').value = `${location.origin}/share/#join=${room}.${invite}`;
        show('invitation', true);
        status('inviteReady');
      } else {
        const [, room, invite] = invited;
        invited = null;
        const { token } = await request('join', { room, token: invite });
        current.identity = { room, token };
        startDeadline();
      }
      if (session !== current) return;
      const peer = setupPeer(current);
      if (host) {
        const description = await gatheredDescription(peer, await peer.createOffer());
        await request('signal', { ...current.identity, description });
      }
      while (session === current && !current.pipe) {
        const result = await request('poll', current.identity);
        if (session !== current || current.pipe) return;
        if (result.closed) { stop('closed'); return; }
        if (host && result.joined && !current.timer) {
          show('invitation', false);
          byId('inviteLink').value = '';
          status('connecting');
          startDeadline();
        }
        if (result.description) {
          await peer.setRemoteDescription(result.description);
          if (!host) {
            const description = await gatheredDescription(peer, await peer.createAnswer());
            await request('signal', { ...current.identity, description });
          }
          return;
        }
        await new Promise(resolve => setTimeout(resolve, result.joined ? 350 : 850));
      }
    } catch (e) {
      if (session === current && !current.pipe) stop(Object.hasOwn(shareCopy[locale], e.message) ? e.message : 'noPath');
    }
  }

  async function sendPickedFiles() {
    const files = pickedFiles;
    if (!files.length || files.length > maxFiles || sendInProgress) return;

    // Direct LAN push mode for discovered Android phones
    if (activeLanTarget && !session?.pipe) {
      sendInProgress = true;
      announce();
      redraw();
      try {
        const target = activeLanTarget;
        const totalLanBytes = files.reduce((s, f) => s + f.size, 0);
        const lanStart = performance.now();
        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          const url = `/api/send-to-peer?ip=${encodeURIComponent(target.ip)}&port=${target.port}&name=${encodeURIComponent(file.name)}`;
          await new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            let prevLoaded = 0;
            xhr.open('PUT', url);
            xhr.setRequestHeader('Content-Type', 'application/octet-stream');
            xhr.upload.onprogress = ev => {
              if (ev.lengthComputable && ev.loaded > prevLoaded) {
                addSendBytes(ev.loaded - prevLoaded);
                prevLoaded = ev.loaded;
              }
            };
            xhr.onload = () => xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error('Send failed'));
            xhr.onerror = () => reject(new Error('Could not reach peer phone'));
            xhr.send(file);
          });
        }
        announce('sent');
        showTransferComplete(
          files.length === 1 ? `Sent: ${files[0].name}` : `Sent ${files.length} files`,
          totalLanBytes,
          performance.now() - lanStart,
        );
        pickedFiles = [];
        byId('files').value = '';
      } catch {
        announce('protocol', true);
      } finally {
        sendInProgress = false;
        redraw();
      }
      return;
    }

    const pipe = session?.pipe;
    if (!pipe) return;
    sendInProgress = true;
    announce();
    try {
      const done = pipe.send(files);
      const transfer = pipe.outgoing;
      const result = await done;
      if (session?.pipe !== pipe || !transfer) return;
      outSummary = { file: { entries: transfer.entries, name: transfer.name, size: transfer.size, bytes: transfer.bytes }, state: result };
      if (result === 'sent') {
        const sentElapsed = transfer.start ? (performance.now() - transfer.start) : 100;
        showTransferComplete(`Sent: ${transferName(transfer)}`, transfer.size, sentElapsed);
      }
      announce(result);
      pickedFiles = [];
      byId('files').value = '';
    } finally {
      sendInProgress = false;
      redraw();
    }
  }

  function setSelectedFiles(fileList) {
    pickedFiles = Array.from(fileList || []);
    announce(pickedFiles.length > maxFiles ? 'selectionLimit' : undefined, true, { limit: maxFiles });
    redraw();
  }

  const dropzone = byId('dropzone');
  ['dragenter', 'dragover'].forEach(ev => {
    dropzone.addEventListener(ev, e => { e.preventDefault(); dropzone.classList.add('dragover'); });
  });
  ['dragleave', 'drop'].forEach(ev => {
    dropzone.addEventListener(ev, e => { e.preventDefault(); dropzone.classList.remove('dragover'); });
  });
  dropzone.addEventListener('drop', e => {
    if (sendInProgress || !e.dataTransfer?.files?.length) return;
    setSelectedFiles(e.dataTransfer.files);
  });

  byId('create').onclick = () => pair(true);
  byId('join').onclick = () => pair(false);
  byId('disconnect').onclick = () => stop('closed');
  byId('copy').onclick = async () => {
    const field = byId('inviteLink');
    try { await navigator.clipboard.writeText(field.value); status('copied'); }
    catch { field.focus(); field.select(); status('copyManually'); }
  };
  byId('files').onchange = () => setSelectedFiles(byId('files').files);
  byId('send').onclick = () => sendPickedFiles();
  byId('accept').onclick = () => acceptIncoming(session?.pipe, session?.pipe?.incoming, false);
  byId('decline').onclick = () => session?.pipe?.decline(session.pipe.incoming);
  async function acceptIncoming(pipe, file, auto = false) {
    if (!pipe || !file || file.sink || saveInProgress || downloads || !canSave(file)) return;
    saveInProgress = true;
    announce();
    redraw();
    try {
      let sink;
      if (!auto && savePicker && file.entries.length === 1) {
        const handle = await window.showSaveFilePicker({ suggestedName: file.name });
        const writer = await handle.createWritable();
        sink = { write: data => writer.write(data), finish: () => writer.close(), abort: () => writer.abort() };
      } else if (file.size > memoryLimit) {
        sink = await diskSink(file.entries);
      } else {
        sink = batchSink(file.entries, memorySink);
      }
      if (!pipe.accept(file, sink)) await sink.abort();
    } catch (e) {
      if (e.name !== 'AbortError' && session?.pipe === pipe) announce('saveError', true);
    } finally {
      saveInProgress = false;
      redraw();
    }
  }

  // Instant QR Share UI bindings
  const quickDropzone = byId('quickDropzone');
  ['dragenter', 'dragover'].forEach(ev => {
    quickDropzone.addEventListener(ev, e => { e.preventDefault(); quickDropzone.classList.add('dragover'); });
  });
  ['dragleave', 'drop'].forEach(ev => {
    quickDropzone.addEventListener(ev, e => { e.preventDefault(); quickDropzone.classList.remove('dragover'); });
  });
  quickDropzone.addEventListener('drop', e => {
    if (e.dataTransfer?.files?.length) handleQuickSelection(e.dataTransfer.files);
  });
  byId('quickFiles').onchange = () => handleQuickSelection(byId('quickFiles').files);
  byId('shareAllQr').onclick = () => {
    if (quickFiles.length) {
      const label = quickFiles.length === 1 ? quickFiles[0].name : copy('batchName', { count: quickFiles.length });
      uploadQuickShare(quickFiles, label);
    }
  };
  byId('clearQuick').onclick = () => {
    quickFiles = [];
    byId('quickFiles').value = '';
    renderQuickFiles();
    show('qrPanel', false);
    text('quickStatus', '');
    if (activeQuickToken) {
      fetch(`/api/quick-share/${activeQuickToken}`, { method: 'DELETE', headers: { 'X-Homedroid-Request': '1' } }).catch(() => {});
      activeQuickToken = null;
    }
  };
  byId('copyQrUrl').onclick = async () => {
    const field = byId('qrUrl');
    try {
      await navigator.clipboard.writeText(field.value);
      text('quickStatus', 'Link copied!');
    } catch {
      field.focus();
      field.select();
      text('quickStatus', 'Select and copy the link.');
    }
  };
  byId('deleteQrShare').onclick = () => {
    show('qrPanel', false);
    if (activeQuickToken) {
      fetch(`/api/quick-share/${activeQuickToken}`, { method: 'DELETE', headers: { 'X-Homedroid-Request': '1' } }).catch(() => {});
      activeQuickToken = null;
    }
    text('quickStatus', 'Share removed.');
  };

  // Header Send & Receive panel bindings
  if (byId('openSendBtn')) {
    byId('openSendBtn').onclick = () => {
      if (session?.pipe || activeLanTarget) {
        const panel = byId('transfers');
        show('transfers', true);
        panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        if (byId('files')) byId('files').click();
      } else {
        const card = byId('quickShareCard');
        card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        if (byId('quickFiles')) byId('quickFiles').click();
      }
    };
  }
  byId('openReceiveBtn').onclick = () => openReceivePanel();
  byId('closeScanner').onclick = () => show('scannerCard', false);
  byId('downloadFromUrl').onclick = () => {
    const val = byId('pasteShareUrl').value.trim();
    if (!handleScannedUrl(val)) {
      byId('scanStatus').classList.add('error');
      text('scanStatus', 'Enter a valid D share link (http://.../d/...).');
    }
  };
  document.querySelectorAll('.side-item[data-jump]').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('.side-item').forEach(el => el.classList.remove('active'));
      btn.classList.add('active');
      const target = byId(btn.dataset.jump);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
  });
  tickThroughput();

  function clearDownloads() {
    if (!downloads) return;
    downloads.urls.forEach(url => URL.revokeObjectURL(url));
    downloads.remove();
    downloads = null;
    byId('downloadList').replaceChildren();
    inSummary = null;
    redraw();
  }
  byId('clearDownloads').onclick = clearDownloads;

  const startLobby = () => {
    lobbyStopped = false;
    if (!useLobby || lobbyDenied) return;
    text('discoveryStatus', copy('looking'));
    previousPeers = null;
    refreshLobby();
  };
  window.addEventListener('pagehide', () => {
    clearDownloads();
    lobbyStopped = true;
    clearTimeout(lobbyTimer);
    stop('closed');
    if (lobby) signalRequest('depart', lobby, { keepalive: true }).catch(() => {});
    lobby = null;
  });
  async function loadSharedTokenFromUrl() {
    const shared = new URLSearchParams(location.search).get('shared');
    if (!shared || !/^[0-9a-f]{32}$/.test(shared)) return;
    activeQuickToken = shared;
    text('quickStatus', 'Shared from Android! Loading QR code…');
    try {
      const res = await fetch(`/api/quick-share/${shared}/meta`, { cache: 'no-store' });
      if (!res.ok) throw new Error('Share not found');
      const data = await res.json();
      byId('qrImage').src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(data.qrSvg)}`;
      text('qrTitle', data.files.length === 1 ? data.files[0].name : copy('batchName', { count: data.files.length }));
      byId('qrUrl').value = data.url;
      byId('openQrUrl').href = data.url;
      show('qrPanel', true);
      text('quickStatus', 'Ready! Scan the QR code or open the link on another device.');
      showTransferComplete('QR Ready', totalUploadBytes, performance.now() - uploadStart);
    } catch {
      text('quickStatus', 'Could not load shared file.');
    }
  }

  window.addEventListener('pageshow', event => { if (event.persisted) startLobby(); });
  render();
  startLobby();
  loadSharedTokenFromUrl();
}

if (typeof document !== 'undefined') directShare();
else if (typeof self !== 'undefined') storageWorker();
