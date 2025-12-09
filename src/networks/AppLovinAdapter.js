import AdNetworkInterface from './AdNetworkInterface.js';

class AppLovinAdapter extends AdNetworkInterface {
  constructor() {
    super();
    this.mraid = null;
  }

  initialize() {
    return new Promise((resolve, reject) => {
      if (typeof mraid === 'undefined') {
        console.warn('MRAID not available, running in test mode');
        this.ready = true;
        resolve();
        return;
      }

      this.mraid = mraid;

      const checkReady = () => {
        if (this.mraid.getState() === 'loading') {
          this.mraid.addEventListener('ready', () => {
            this.onMraidReady();
            resolve();
          });
        } else {
          this.onMraidReady();
          resolve();
        }
      };

      if (this.mraid.getState) {
        checkReady();
      } else {
        this.mraid.addEventListener('ready', () => {
          this.onMraidReady();
          resolve();
        });
      }
    });
  }

  onMraidReady() {
    this.ready = true;
    console.log('MRAID ready');

    this.mraid.addEventListener('stateChange', (state) => {
      console.log('MRAID state changed:', state);
    });

    this.mraid.addEventListener('error', (message, action) => {
      console.error('MRAID error:', message, action);
    });
  }

  showEndCard() {
    console.log('Showing end card');
  }

  openStore() {
    if (this.mraid && this.mraid.open) {
      const storeUrl = this.getStoreUrl();
      console.log('Opening store:', storeUrl);
      this.mraid.open(storeUrl);
    } else {
      console.log('Test mode: Would open store');
      window.open('https://example.com/store', '_blank');
    }
  }

  getStoreUrl() {
    const platform = this.detectPlatform();

    if (platform === 'ios') {
      return 'https://apps.apple.com/app/your-game';
    } else if (platform === 'android') {
      return 'https://play.google.com/store/apps/details?id=com.your.game';
    }

    return 'https://example.com/store';
  }

  detectPlatform() {
    const ua = navigator.userAgent.toLowerCase();

    if (ua.includes('iphone') || ua.includes('ipad') || ua.includes('ipod')) {
      return 'ios';
    } else if (ua.includes('android')) {
      return 'android';
    }

    return 'unknown';
  }

  trackEvent(eventName, params = {}) {
    super.trackEvent(eventName, params);

    if (this.mraid && typeof this.mraid.sendEvent === 'function') {
      this.mraid.sendEvent(eventName, params);
    }
  }
}

export default AppLovinAdapter;
