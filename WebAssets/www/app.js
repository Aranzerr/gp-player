(function () {
  "use strict";

  var settings = {
    core: {
      fontDirectory: "vendor/alphaTab/font/",
      useWorkers: false
    },
    display: {
      staveProfile: "Default"
    },
    player: {
      enablePlayer: true,
      enableCursor: true,
      enableUserInteraction: true,
      soundFont: "vendor/alphaTab/soundfont/sonivox.sf2",
      scrollElement: document.getElementById("viewport")
    }
  };

  var api = new window.alphaTab.AlphaTabApi(document.getElementById("alphaTab"), settings);

  var lastTick = 0;
  var loopState = 0; // 0 = idle, 1 = A marked, 2 = looping A-B
  var loopStartTick = null;
  var loopEndTick = null;
  var metronomeOn = false;

  var playPauseBtn = document.getElementById("btn-playpause");
  var stopBtn = document.getElementById("btn-stop");
  var speedInput = document.getElementById("speed");
  var speedLabel = document.getElementById("speed-label");
  var metronomeBtn = document.getElementById("btn-metronome");
  var loopBtn = document.getElementById("btn-loop");
  var tracksContainer = document.getElementById("tracks");

  playPauseBtn.addEventListener("click", function () {
    api.playPause();
  });

  stopBtn.addEventListener("click", function () {
    api.stop();
  });

  speedInput.addEventListener("input", function () {
    var value = parseInt(speedInput.value, 10);
    api.playbackSpeed = value / 100;
    speedLabel.textContent = value + "%";
  });

  metronomeBtn.addEventListener("click", function () {
    metronomeOn = !metronomeOn;
    api.metronomeVolume = metronomeOn ? 1 : 0;
    metronomeBtn.textContent = "Metronome: " + (metronomeOn ? "On" : "Off");
    metronomeBtn.classList.toggle("active", metronomeOn);
  });

  loopBtn.addEventListener("click", function () {
    if (loopState === 0) {
      loopStartTick = lastTick;
      loopState = 1;
      loopBtn.textContent = "A-B Loop: set B...";
      loopBtn.classList.add("active");
    } else if (loopState === 1) {
      loopEndTick = lastTick;
      if (loopEndTick <= loopStartTick) {
        var tmp = loopStartTick;
        loopStartTick = loopEndTick;
        loopEndTick = tmp;
      }
      api.playbackRange = { startTick: loopStartTick, endTick: loopEndTick };
      api.isLooping = true;
      loopState = 2;
      loopBtn.textContent = "A-B Loop: On";
    } else {
      api.isLooping = false;
      api.playbackRange = null;
      loopState = 0;
      loopBtn.textContent = "A-B Loop: Off";
      loopBtn.classList.remove("active");
    }
  });

  function renderTracks() {
    tracksContainer.innerHTML = "";
    if (!api.score) {
      return;
    }
    api.score.tracks.forEach(function (track) {
      var row = document.createElement("div");
      row.className = "track-row";

      var label = document.createElement("span");
      label.textContent = track.name || ("Track " + (track.index + 1));
      row.appendChild(label);

      var muteBtn = document.createElement("button");
      muteBtn.textContent = "Mute";
      muteBtn.addEventListener("click", function () {
        var isMuted = !track.playbackInfo.isMute;
        api.changeTrackMute([track], isMuted);
        muteBtn.classList.toggle("active", isMuted);
      });
      row.appendChild(muteBtn);

      var soloBtn = document.createElement("button");
      soloBtn.textContent = "Solo";
      soloBtn.addEventListener("click", function () {
        var isSolo = !track.playbackInfo.isSolo;
        api.changeTrackSolo([track], isSolo);
        soloBtn.classList.toggle("active", isSolo);
      });
      row.appendChild(soloBtn);

      tracksContainer.appendChild(row);
    });
  }

  function resetLoopState() {
    loopState = 0;
    loopStartTick = null;
    loopEndTick = null;
    api.isLooping = false;
    api.playbackRange = null;
    loopBtn.textContent = "A-B Loop: Off";
    loopBtn.classList.remove("active");
  }

  api.playerPositionChanged.on(function (e) {
    lastTick = e.currentTick;
  });

  api.playerStateChanged.on(function (e) {
    playPauseBtn.textContent = e.state === 1 ? "Pause" : "Play";
  });

  api.scoreLoaded.on(function () {
    resetLoopState();
    renderTracks();
  });

  api.error.on(function (err) {
    console.error("alphaTab error", err);
  });

  // Called from native Swift side after the user picks a file in the Files app.
  window.loadGPFileFromNative = function (base64Data, fileName) {
    try {
      var binary = atob(base64Data);
      var bytes = new Uint8Array(binary.length);
      for (var i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      api.load(bytes);
    } catch (e) {
      console.error("Failed to load file " + fileName, e);
    }
  };
})();
