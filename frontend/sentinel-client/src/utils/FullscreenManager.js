class FullscreenManager {
  constructor(onExit) {
    this.onExit = onExit;
    this.isFullscreen = false;
    // Store bound reference so removeEventListener can match it
    this._boundHandler = this.handleFullscreenChange.bind(this);
  }

  init() {
    document.addEventListener('fullscreenchange', this._boundHandler);
    document.addEventListener('webkitfullscreenchange', this._boundHandler);
    document.addEventListener('mozfullscreenchange', this._boundHandler);
    document.addEventListener('MSFullscreenChange', this._boundHandler);
  }

  handleFullscreenChange() {
    const isCurrentlyFullscreen = !!(
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.mozFullScreenElement ||
      document.msFullscreenElement
    );

    if (this.isFullscreen && !isCurrentlyFullscreen) {
      this.onExit();
    }

    this.isFullscreen = isCurrentlyFullscreen;
  }

  async enter() {
    const elem = document.documentElement;
    try {
      if (elem.requestFullscreen) {
        await elem.requestFullscreen();
      } else if (elem.webkitRequestFullscreen) {
        await elem.webkitRequestFullscreen();
      } else if (elem.mozRequestFullScreen) {
        await elem.mozRequestFullScreen();
      } else if (elem.msRequestFullscreen) {
        await elem.msRequestFullscreen();
      }
      this.isFullscreen = true;
      return true;
    } catch (error) {
      console.error('Fullscreen error:', error);
      return false;
    }
  }

  exit() {
    if (document.exitFullscreen) {
      document.exitFullscreen();
    } else if (document.webkitExitFullscreen) {
      document.webkitExitFullscreen();
    } else if (document.mozCancelFullScreen) {
      document.mozCancelFullScreen();
    } else if (document.msExitFullscreen) {
      document.msExitFullscreen();
    }
  }

  cleanup() {
    document.removeEventListener('fullscreenchange', this._boundHandler);
    document.removeEventListener('webkitfullscreenchange', this._boundHandler);
    document.removeEventListener('mozfullscreenchange', this._boundHandler);
    document.removeEventListener('MSFullscreenChange', this._boundHandler);
  }
}

export default FullscreenManager;
