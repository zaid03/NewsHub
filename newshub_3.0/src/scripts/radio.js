window.globalRadioState = window.globalRadioState || {
    currentAudio: null,
    currentStation: null,
    isPlaying: false,
    volume: 50
};

class RadioPlayer {
    constructor() {
        this.currentAudio = window.globalRadioState.currentAudio;
        this.currentPlayButton = null;
        this.radioStations = [];
        this.currentStation = window.globalRadioState.currentStation;
        this.init();
    }

    async init() {
        try {
            await this.fetchRadioStations();
            this.renderRadioStations();
            this.restorePlayingState();
        } catch (error) {
            this.showError();
        }

        window.radioController = this;
    }

    restorePlayingState() {
        if (window.globalRadioState.isPlaying && window.globalRadioState.currentStation) {
            const stationCard = document.querySelector(`[data-station-id="${window.globalRadioState.currentStation.id}"]`);
            if (stationCard) {
                const playButton = stationCard.querySelector('.play-btn');
                const playText = playButton.querySelector('.play-text');
                const volumeSlider = stationCard.querySelector('.volume-slider');
                playButton.classList.add('playing');
                playText.innerHTML = '<i class="fa fa-stop"></i>';
                this.currentPlayButton = playButton;
                if (volumeSlider) {
                    volumeSlider.value = window.globalRadioState.volume;
                    const volumeLabel = volumeSlider.nextElementSibling;
                    if (volumeLabel) {
                        volumeLabel.textContent = window.globalRadioState.volume + '%';
                    }
                }
            }
        }
    }

    async fetchRadioStations() {
        const response = await fetch('http://localhost:3000/api/radio', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Failed to fetch radio stations');
        }

        const data = await response.json();
        
        if (data.success) {
            this.radioStations = data.radio;
        } else {
            throw new Error(data.message || 'Failed to load radio stations');
        }
    }

    renderRadioStations() {
        const loadingElement = document.getElementById('loading');
        const containerElement = document.getElementById('radio-container');
        
        loadingElement.style.display = 'none';
        
        if (this.radioStations.length === 0) {
            containerElement.innerHTML = '<p class="no-stations">No radio stations available.</p>';
            return;
        }

        containerElement.innerHTML = this.radioStations.map(station => 
            this.createRadioCard(station)
        ).join('');

        this.attachEventListeners();
    }

    createRadioCard(station) {
        const imagePath = `./assets/radios/${station.photo}`;
        return `
            <div class="radio-card" data-station-id="${station.id}">
                <div class="radio-header">
                    <img src="${imagePath}" alt="${station.name}" class="radio-photo" 
                        onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                    <div class="radio-photo error" style="display: none;">IMG</div>
                    <div class="radio-info">
                        <h3>${this.escapeHtml(station.name)}</h3>
                        <span class="radio-genre">${this.escapeHtml(station.genre)}</span>
                    </div>
                </div>
                <div class="radio-description">
                    ${this.escapeHtml(station.description)}
                </div>
                <div class="radio-controls">
                    <button class="play-btn" data-url="${station.link}" data-name="${this.escapeHtml(station.name)}">
                        <span class="play-text">
                            <i class="fa fa-play"></i>
                            <i class="fa fa-stop" style="display: none;"></i>
                            <i class="fa fa-spinner fa-spin" style="display: none;"></i>
                        </span>
                    </button>
                    <div class="volume-control">
                        <input type="range" min="0" max="100" value="50" class="volume-slider">
                        <span class="volume-label">50%</span>
                    </div>
                </div>
            </div>
        `;
    }

    attachEventListeners() {
        const miniPlay = document.getElementById('mini-play-btn');
        const miniStop = document.getElementById('mini-stop-btn');
        const miniVolume = document.getElementById('mini-volume-slider');
        if (miniPlay) {
            miniPlay.onclick = () => this.playFromMiniPlayer();
        }

        if (miniStop) {
            miniStop.onclick = () => this.stopFromMiniPlayer();
        }

        if (miniVolume) {
            miniVolume.oninput = (e) => {
                const volume = e.target.value;
                document.getElementById('mini-volume-label').textContent = volume + '%';
                this.setVolumeFromMiniPlayer(volume);
            };
        }
        document.querySelectorAll('.play-btn').forEach(button => {
            button.addEventListener('click', (e) => this.togglePlay(e));
        });

        document.querySelectorAll('.volume-slider').forEach(slider => {
            slider.addEventListener('input', (e) => this.updateVolume(e));
        });
    }

    togglePlay(event) {
        const button = event.currentTarget;
        const url = button.dataset.url;
        const name = button.dataset.name;
        const playText = button.querySelector('.play-text');
        const stationCard = button.closest('.radio-card');
        const stationId = stationCard.dataset.stationId;

        if (window.globalRadioState.isPlaying && window.globalRadioState.currentAudio) {
            if (window.globalRadioState.currentStation && window.globalRadioState.currentStation.id == stationId) {
                this.stopAudio();
                return;
            } else {
                this.stopAudio();
            }
        }
        this.playAudio(url, button, name);
    }

    playAudio(url, button, name) {
        try {
            if (window.globalRadioState.currentAudio) {
                window.globalRadioState.currentAudio.pause();
                window.globalRadioState.currentAudio = null;
            }

            const newAudio = new Audio(url);
            const audio = newAudio;
            window.globalRadioState.currentAudio = newAudio;
            this.currentAudio = newAudio;
            this.currentPlayButton = button;
            
            const playIcon = button.querySelector('.fa-play');
            const stopIcon = button.querySelector('.fa-stop');
            const spinnerIcon = button.querySelector('.fa-spinner');
            const volumeSlider = button.closest('.radio-card').querySelector('.volume-slider');
            const stationCard = button.closest('.radio-card');
            const stationId = stationCard.dataset.stationId;
            const station = this.radioStations.find(s => s.id == stationId);
            window.globalRadioState.currentStation = station;
            window.globalRadioState.isPlaying = true;
            window.globalRadioState.volume = parseInt(volumeSlider.value);
            this.currentStation = station;
            this.updateMiniPlayer(station, true);
            newAudio.volume = volumeSlider.value / 100;
            button.classList.add('playing');
            audio.addEventListener('playing', () => {
                if (window.globalRadioState.currentAudio !== audio) return;
                playIcon.style.display = 'none';
                stopIcon.style.display = 'inline-block';
                spinnerIcon.style.display = 'none';
            });

            audio.addEventListener('waiting', () => {
                if (window.globalRadioState.currentAudio !== audio) return;
                playIcon.style.display = 'none';
                stopIcon.style.display = 'none';
                spinnerIcon.style.display = 'inline-block';
            });

            audio.addEventListener('pause', () => {
                if (window.globalRadioState.currentAudio !== audio) return;
                playIcon.style.display = 'inline-block';
                stopIcon.style.display = 'none';
                spinnerIcon.style.display = 'none';
            });
            newAudio.addEventListener('error', (e) => {
                console.error('Audio error:', e);
                this.stopAudio();
                alert('Failed to load radio stream. Please try another station.');
            });
            
            newAudio.addEventListener('ended', () => {
                this.stopAudio();
            });
            newAudio.play().catch(error => {
                console.error('Play error:', error);
                this.stopAudio();
                alert('Failed to play radio stream. Please try again.');
            });
        } catch (error) {
            console.error('Error creating audio:', error);
            this.stopAudio();
            alert('Failed to create audio player.');
        }
    }
    stopAudio() {
        if (window.globalRadioState.currentAudio) {
            window.globalRadioState.currentAudio.pause();
            window.globalRadioState.currentAudio.currentTime = 0;
            window.globalRadioState.currentAudio = null;
        }

        window.globalRadioState.isPlaying = false;
        window.globalRadioState.currentStation = null;

        this.updateMiniPlayer(null, false);

        this.currentAudio = null;
        this.currentStation = null;

        document.querySelectorAll('.play-btn').forEach(button => {
            button.classList.remove('playing');

            const playIcon = button.querySelector('.fa-play');
            const stopIcon = button.querySelector('.fa-stop');
            const spinnerIcon = button.querySelector('.fa-spinner');

            if (playIcon) playIcon.style.display = 'inline-block';
            if (stopIcon) stopIcon.style.display = 'none';
            if (spinnerIcon) spinnerIcon.style.display = 'none';
        });

        this.currentPlayButton = null;
    }
    updateVolume(event) {
        const slider = event.target;
        const volumeLabel = slider.nextElementSibling;
        const volume = slider.value;
        
        volumeLabel.textContent = volume + '%';
        window.globalRadioState.volume = parseInt(volume);
        if (window.globalRadioState.currentAudio) {
            window.globalRadioState.currentAudio.volume = volume / 100;
        }
        
        if (this.currentAudio) {
            this.currentAudio.volume = volume / 100;
        }

        const miniSlider = document.getElementById('mini-volume-slider');
        const miniLabel = document.getElementById('mini-volume-label');

        if (miniSlider) miniSlider.value = volume;
        if (miniLabel) miniLabel.textContent = volume + '%';
    }

    showError() {
        const loadingElement = document.getElementById('loading');
        const errorElement = document.getElementById('error');
        
        if (loadingElement) {
            loadingElement.style.display = 'none';
        }
        if (errorElement) {
            errorElement.style.display = 'block';
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    updateMiniPlayer(radio, isPlaying) {
        const miniPlayer = document.getElementById('radio-mini-player');
        const placeholder = document.getElementById('radio-placeholder');

        if (!miniPlayer || !placeholder) return;

        if (!radio) {
            miniPlayer.style.display = 'none';
            placeholder.style.display = 'block';
            return;
        }

        miniPlayer.style.display = 'block';
        placeholder.style.display = 'none';

        document.getElementById('current-radio-name').textContent = radio.name;
        document.getElementById('current-radio-genre').textContent = radio.genre;

        const playBtn = document.getElementById('mini-play-btn');
        const stopBtn = document.getElementById('mini-stop-btn');
        const volumeSlider = document.getElementById('mini-volume-slider');
        const volumeLabel = document.getElementById('mini-volume-label');

        volumeSlider.value = window.globalRadioState.volume;
        volumeLabel.textContent = window.globalRadioState.volume + '%';

        playBtn.style.display = isPlaying ? 'none' : 'inline-flex';
        stopBtn.style.display = isPlaying ? 'inline-flex' : 'none';
    }

    playFromMiniPlayer() {
        if (!window.globalRadioState.currentStation) return;

        if (!window.globalRadioState.currentAudio) return;

        window.globalRadioState.currentAudio.play();
        window.globalRadioState.isPlaying = true;

        this.updateMiniPlayer(
            window.globalRadioState.currentStation,
            true
        );

        this.restorePlayingState();
    }

    stopFromMiniPlayer() {
        this.stopAudio();
    }

    setVolumeFromMiniPlayer(volume) {
        volume = parseInt(volume);

        window.globalRadioState.volume = volume;

        if (window.globalRadioState.currentAudio) {
            window.globalRadioState.currentAudio.volume = volume / 100;
        }

        const slider = document.querySelector('.volume-slider');
        const label = slider?.nextElementSibling;

        if (slider) slider.value = volume;
        if (label) label.textContent = volume + '%';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('radio-container')) {
        new RadioPlayer();
    }
});

window.addEventListener('beforeunload', () => {
    console.log('Page unloading, audio state preserved');
});

document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
        setTimeout(() => {
            if (window.globalRadioState.isPlaying && window.globalRadioState.currentStation) {
                const stationCard = document.querySelector(`[data-station-id="${window.globalRadioState.currentStation.id}"]`);
                if (stationCard) {
                    const playButton = stationCard.querySelector('.play-btn');
                    const playText = playButton.querySelector('.play-text');
                    
                    if (playButton && !playButton.classList.contains('playing')) {
                        playButton.classList.add('playing');
                        if (playText) {
                            playText.innerHTML = '<i class="fa fa-stop"></i>';
                        }
                    }
                }
            }
        }, 100);
    }
});