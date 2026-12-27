'use strict';
function trustedPhotoSender(event, contents) {
  try {
    if (!contents || contents.isDestroyed() || !event || event.sender !== contents) return false;
    const frame = event.senderFrame;
    return !!frame && frame === contents.mainFrame && frame.parent === null &&
      frame.origin === 'app://photo' && frame.url === 'app://photo/index.html';
  } catch { return false; }
}
function guardIPC(ipc, getContents) {
  const authorize = (event) => {
    try { return trustedPhotoSender(event, getContents()); } catch { return false; }
  };
  return {
    authorize,
    on(channel, handler) {
      ipc.on(channel, (event, ...args) => {
        if (!authorize(event)) {
          if (event && channel === 'sync') event.returnValue = null;
          return;
        }
        return handler(event, ...args);
      });
    },
    handle(channel, handler) {
      ipc.handle(channel, (event, ...args) => {
        if (!authorize(event)) throw new Error('Unauthorized application request');
        return handler(event, ...args);
      });
    },
  };
}
module.exports = { trustedPhotoSender, guardIPC };
