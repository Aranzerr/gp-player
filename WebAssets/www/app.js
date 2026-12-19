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
      enableAnimatedBeatCursor: true,
      enableUserInteraction: true,
      scrollMode: "Continuous",
      soundFont: "vendor/alphaTab/soundfont/sonivox.sf2",
      scrollElement: document.getElementById("viewport")
    }
  };

  var api = new window.alphaTab.AlphaTabApi(document.getElementById("alphaTab"), settings);

  var loopStartTick = null;
  var loopEndTick = null;
  var loopStartBeat = null;
  var loopEndBeat = null;
  var loopActive = false;
  var metronomeOn = false;
  var visibleTrackIndexes = new Set();

  var playPauseBtn = document.getElementById("btn-playpause");
  var stopBtn = document.getElementById("btn-stop");
  var speedInput = document.getElementById("speed");
  var speedLabel = document.getElementById("speed-label");
  var metronomeBtn = document.getElementById("btn-metronome");
  var loopBtn = document.getElementById("btn-loop");
  var loopControls = document.getElementById("loop-controls");
  var tracksContainer = document.getElementById("tracks");
  var alphaTabEl = document.getElementById("alphaTab");

  // Persistent A/B loop point markers, drawn on top of the notation.
  // Independent from the playback cursor so they stay visible while
  // the user fine-tunes exact A/B positions.
  var markerA = document.createElement("div");
  markerA.className = "loop-marker loop-marker-a";
  markerA.style.display = "none";
  alphaTabEl.appendChild(markerA);

  var markerB = document.createElement("div");
  markerB.className = "loop-marker loop-marker-b";
  markerB.style.display = "none";
  alphaTabEl.appendChild(markerB);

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

  // Which tracks to use when resolving a tick to a concrete Beat for
  // marker placement - must be a track that is actually being rendered,
  // otherwise boundsLookup.findBeat() below would find nothing.
  function trackSetForLookup() {
    var indexes;
    if (visibleTrackIndexes.size > 0) {
      indexes = Array.from(visibleTrackIndexes);
    } else if (api.score) {
      indexes = api.score.tracks.map(function (t) { return t.index; });
    } else {
      indexes = [];
    }
    return new Set(indexes);
  }

  function findBeatAtTick(tick) {
    if (!api.tickCache || !api.score) {
      return null;
    }
    try {
      var result = api.tickCache.findBeat(trackSetForLookup(), tick);
      return result ? result.beat : null;
    } catch (e) {
      console.error("findBeatAtTick failed", e);
      return null;
    }
  }

  function positionMarker(markerEl, beat) {
    if (!beat || !api.boundsLookup) {
      markerEl.style.display = "none";
      return;
    }
    var beatBounds = api.boundsLookup.findBeat(beat);
    if (!beatBounds) {
      markerEl.style.display = "none";
      return;
    }
    var barBounds = beatBounds.barBounds.masterBarBounds;
    markerEl.style.display = "block";
    markerEl.style.left = beatBounds.onNotesX + "px";
    markerEl.style.top = barBounds.realBounds.y + "px";
    markerEl.style.height = barBounds.realBounds.h + "px";
  }

  function updateLoopMarkers() {
    positionMarker(markerA, loopStartBeat);
    positionMarker(markerB, loopEndBeat);
  }

  function makeNudgeGroup(label) {
    var group = document.createElement("span");
    group.className = "nudge-group";

    var tag = document.createElement("span");
    tag.className = "nudge-label";
    tag.textContent = label + ":";
    group.appendChild(tag);

    function currentBeat() {
      return label === "A" ? loopStartBeat : loopEndBeat;
    }

    function applyNudge(newBeat) {
      if (!newBeat) {
        return;
      }
      var newTick = newBeat.absolutePlaybackStart;
      if (label === "A") {
        loopStartBeat = newBeat;
        loopStartTick = newTick;
      } else {
        loopEndBeat = newBeat;
        loopEndTick = newTick;
      }
      if (loopActive && loopStartTick !== null && loopEndTick !== null) {
        api.playbackRange = { startTick: loopStartTick, endTick: loopEndTick };
      }
      api.tickPosition = newTick;
      updateLoopMarkers();
    }

    var prevBtn = document.createElement("button");
    prevBtn.textContent = "\u25C0";
    prevBtn.title = "Move " + label + " to the previous beat";
    prevBtn.addEventListener("click", function () {
      var beat = currentBeat();
      if (beat && beat.previousBeat) {
        applyNudge(beat.previousBeat);
      }
    });
    group.appendChild(prevBtn);

    var nextBtn = document.createElement("button");
    nextBtn.textContent = "\u25B6";
    nextBtn.title = "Move " + label + " to the next beat";
    nextBtn.addEventListener("click", function () {
      var beat = currentBeat();
      if (beat && beat.nextBeat) {
        applyNudge(beat.nextBeat);
      }
    });
    group.appendChild(nextBtn);

    return group;
  }

  function updateLoopFineControls() {
    loopControls.innerHTML = "";
    if (loopStartBeat) {
      loopControls.appendChild(makeNudgeGroup("A"));
    }
    if (loopEndBeat) {
      loopControls.appendChild(makeNudgeGroup("B"));
    }
  }

  // A-B loop, driven by api.tickPosition (works while playing, paused or
  // stopped) instead of the playback-position event, which only fires
  // while the transport is actually running.
  loopBtn.addEventListener("click", function () {
    if (!loopActive && loopStartTick === null) {
      loopStartTick = api.tickPosition;
      loopStartBeat = findBeatAtTick(loopStartTick);
      loopBtn.textContent = "A-B Loop: tap to set B";
      loopBtn.classList.add("active");
      updateLoopMarkers();
      updateLoopFineControls();
      return;
    }

    if (!loopActive && loopStartTick !== null) {
      loopEndTick = api.tickPosition;
      loopEndBeat = findBeatAtTick(loopEndTick);
      if (loopEndTick <= loopStartTick) {
        var tmpTick = loopStartTick;
        loopStartTick = loopEndTick;
        loopEndTick = tmpTick;
        var tmpBeat = loopStartBeat;
        loopStartBeat = loopEndBeat;
        loopEndBeat = tmpBeat;
      }
      api.playbackRange = { startTick: loopStartTick, endTick: loopEndTick };
      api.isLooping = true;
      api.tickPosition = loopStartTick;
      loopActive = true;
      loopBtn.textContent = "A-B Loop: On (tap to clear)";
      updateLoopMarkers();
      updateLoopFineControls();
      return;
    }

    api.isLooping = false;
    api.playbackRange = null;
    loopStartTick = null;
    loopEndTick = null;
    loopStartBeat = null;
    loopEndBeat = null;
    loopActive = false;
    loopBtn.textContent = "A-B Loop: Off";
    loopBtn.classList.remove("active");
    updateLoopMarkers();
    updateLoopFineControls();
  });

  function resetLoopState() {
    loopStartTick = null;
    loopEndTick = null;
    loopStartBeat = null;
    loopEndBeat = null;
    loopActive = false;
    api.isLooping = false;
    api.playbackRange = null;
    loopBtn.textContent = "A-B Loop: Off";
    loopBtn.classList.remove("active");
    updateLoopMarkers();
    updateLoopFineControls();
  }

  // Which tracks' notation is actually drawn. Independent from mute/solo,
  // which only affect audio. Defaults to "all tracks visible" on load.
  function applyVisibleTracks() {
    if (!api.score) {
      return;
    }
    var tracks = api.score.tracks.filter(function (t) {
      return visibleTrackIndexes.has(t.index);
    });
    if (tracks.length === 0) {
      // never let the user hide every track at once
      tracks = api.score.tracks;
    }
    api.renderTracks(tracks);
  }

  function rebuildTrackList() {
    tracksContainer.innerHTML = "";
    if (!api.score) {
      return;
    }
    try {
      api.score.tracks.forEach(function (track) {
        var row = document.createElement("div");
        row.className = "track-row";

        var label = document.createElement("span");
        label.textContent = track.name || ("Track " + (track.index + 1));
        row.appendChild(label);

        var viewBtn = document.createElement("button");
        viewBtn.textContent = "View";
        viewBtn.title = "Show/hide this track's notation";
        viewBtn.classList.toggle("active", visibleTrackIndexes.has(track.index));
        viewBtn.addEventListener("click", function () {
          if (visibleTrackIndexes.has(track.index)) {
            visibleTrackIndexes.delete(track.index);
          } else {
            visibleTrackIndexes.add(track.index);
          }
          viewBtn.classList.toggle("active", visibleTrackIndexes.has(track.index));
          applyVisibleTracks();
        });
        row.appendChild(viewBtn);

        var muteBtn = document.createElement("button");
        muteBtn.textContent = "Mute";
        var isMuted = !!(track.playbackInfo && track.playbackInfo.isMute);
        muteBtn.classList.toggle("active", isMuted);
        muteBtn.addEventListener("click", function () {
          isMuted = !isMuted;
          api.changeTrackMute([track], isMuted);
          muteBtn.classList.toggle("active", isMuted);
        });
        row.appendChild(muteBtn);

        var soloBtn = document.createElement("button");
        soloBtn.textContent = "Solo";
        var isSolo = !!(track.playbackInfo && track.playbackInfo.isSolo);
        soloBtn.classList.toggle("active", isSolo);
        soloBtn.addEventListener("click", function () {
          isSolo = !isSolo;
          api.changeTrackSolo([track], isSolo);
          soloBtn.classList.toggle("active", isSolo);
        });
        row.appendChild(soloBtn);

        var volumeLabel = document.createElement("span");
        volumeLabel.className = "vol-label";
        volumeLabel.textContent = "100%";

        var volumeInput = document.createElement("input");
        volumeInput.type = "range";
        volumeInput.className = "vol-slider";
        volumeInput.min = "0";
        volumeInput.max = "150";
        volumeInput.step = "5";
        volumeInput.value = "100";
        volumeInput.addEventListener("input", function () {
          var v = parseInt(volumeInput.value, 10);
          volumeLabel.textContent = v + "%";
          api.changeTrackVolume([track], v / 100);
        });
        row.appendChild(volumeInput);
        row.appendChild(volumeLabel);

        tracksContainer.appendChild(row);
      });
    } catch (e) {
      console.error("rebuildTrackList failed", e);
    }
  }

  // Tap a note/beat to move the playback cursor there - lets you choose
  // where to start playing from, whether stopped, paused or playing.
  api.beatMouseDown.on(function (beat) {
    try {
      api.tickPosition = beat.absolutePlaybackStart;
    } catch (e) {
      console.error("seek on tap failed", e);
    }
  });

  api.playerStateChanged.on(function (e) {
    playPauseBtn.textContent = e.state === 1 ? "Pause" : "Play";
  });

  api.scoreLoaded.on(function () {
    resetLoopState();
    visibleTrackIndexes = new Set(api.score.tracks.map(function (t) {
      return t.index;
    }));
    rebuildTrackList();
    applyVisibleTracks();
  });

  api.error.on(function (err) {
    console.error("alphaTab error", err);
  });

  // Reposition the A/B markers whenever the notation re-lays-out (initial
  // render, resize, track view changes, etc.) so they stay aligned.
  api.postRenderFinished.on(function () {
    updateLoopMarkers();
  });

  // The WKWebView content area can settle/resize slightly after first
  // load (safe-area insets, rotation). Re-render once shortly after load
  // so the cursor overlay and layout are measured against the final size.
  window.addEventListener("resize", function () {
    api.render();
  });
  setTimeout(function () {
    api.render();
  }, 300);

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
