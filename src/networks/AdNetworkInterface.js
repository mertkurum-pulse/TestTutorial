class AdNetworkInterface {
  constructor() {
    this.ready = false;
  }

  initialize() {
    throw new Error('initialize() must be implemented by subclass');
  }

  isReady() {
    return this.ready;
  }

  showEndCard() {
    throw new Error('showEndCard() must be implemented by subclass');
  }

  openStore() {
    throw new Error('openStore() must be implemented by subclass');
  }

  trackEvent(eventName, params = {}) {
    console.log(`Event: ${eventName}`, params);
  }
}

export default AdNetworkInterface;
