let localSharing;

function prepareLibrary(hostname) {
  localSharing = ['localhost', '127.0.0.1', '[::1]', '::1'].includes(hostname);
}

export { prepareLibrary, localSharing };
