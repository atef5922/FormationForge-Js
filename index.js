// @ts-nocheck
const field = document.getElementById('field');
const fieldWrapper = document.getElementById('fieldWrapper');
const playerFormElement = document.getElementById('playerForm');
const exportBtn = document.getElementById('exportBtn');
const clearBtn = document.getElementById('clearBtn');
const bench = document.getElementById('bench');
const formationContainer = document.getElementById('formationContainer');
const tacticalInsight = document.getElementById('tacticalInsight');
const totalPlayersEl = document.getElementById('totalPlayers');
const fieldPlayersEl = document.getElementById('fieldPlayers');
const benchPlayersEl = document.getElementById('benchPlayers');
const zoomInBtn = document.getElementById('zoomIn');
const zoomOutBtn = document.getElementById('zoomOut');
const resetZoomBtn = document.getElementById('resetZoom');
const zoomLevelDisplay = document.getElementById('zoomLevel');

let isDragging = false;
let offsetX = 0,
  offsetY = 0;
let currentZoom = 1;

let playersData = [];

// Initialize app
function init() {
  const savedPlayers = localStorage.getItem('players');
  if (savedPlayers) {
    playersData = JSON.parse(savedPlayers);
    playersData.forEach(createPlayerElement);
  }
  
  const savedZoom = localStorage.getItem('zoomLevel');
  if (savedZoom) {
    currentZoom = parseFloat(savedZoom);
    applyZoom(currentZoom);
  }
  
  updateStats();
  updateTacticalInsight();
  setupFormationTemplates();
}

// Update statistics
function updateStats() {
  const total = playersData.length;
  const onField = playersData.filter(p => p.location === 'field').length;
  const onBench = playersData.filter(p => p.location === 'bench').length;
  
  totalPlayersEl.textContent = total;
  fieldPlayersEl.textContent = onField;
  benchPlayersEl.textContent = onBench;
}

// Update tactical insight
function updateTacticalInsight() {
  const fieldPlayers = playersData.filter(p => p.location === 'field');
  const gkCount = fieldPlayers.filter(p => p.position === 'Goalkeeper').length;
  const defCount = fieldPlayers.filter(p => p.position === 'Defender').length;
  const strikerCount = fieldPlayers.filter(p => p.position === 'Striker').length;
  
  let insight = '';
  if (fieldPlayers.length === 0) {
    insight = 'Drag players onto the field to start building your formation';
  } else if (fieldPlayers.length < 11) {
    insight = 'Building your squad... ' + (11 - fieldPlayers.length) + ' more players needed';
  } else if (gkCount === 0) {
    insight = 'No goalkeeper on field! Add a keeper to complete your formation';
  } else if (gkCount > 1) {
    insight = 'Multiple goalkeepers detected. Consider using one keeper';
  } else if (defCount < 3) {
    insight = 'Tip: Consider adding more defenders for better defensive coverage';
  } else if (strikerCount === 0) {
    insight = 'Tip: Add strikers to create attacking opportunities';
  } else if (fieldPlayers.length === 11) {
    insight = 'Perfect! Your formation is complete and ready for battle';
  } else {
    insight = 'Formation in progress: ' + fieldPlayers.length + '/11 players on field';
  }
  
  tacticalInsight.innerHTML = '<i class="fas fa-lightbulb"></i><span>' + insight + '</span>';
}

// Setup formation templates
function setupFormationTemplates() {
  const templateButtons = document.querySelectorAll('.template-btn');
  for (let i = 0; i < templateButtons.length; i++) {
    templateButtons[i].addEventListener('click', function() {
      const formation = this.getAttribute('data-formation');
      applyFormationTemplate(formation);
      showNotification('Applied ' + formation + ' formation template!', 'success');
    });
  }
}

// Apply formation template
function applyFormationTemplate(formation) {
  // Clear existing field players
  for (let i = 0; i < playersData.length; i++) {
    if (playersData[i].location === 'field') {
      playersData[i].location = 'bench';
      playersData[i].xPercent = 0;
      playersData[i].yPercent = 0;
    }
  }
  
  // Get available players
  const availablePlayers = [];
  for (let i = 0; i < playersData.length; i++) {
    if (playersData[i].location === 'bench') {
      availablePlayers.push(playersData[i]);
    }
  }
  
  if (availablePlayers.length < 11) {
    showNotification('Not enough players! Add more players to use templates.', 'error');
    return;
  }
  
  // Formation patterns
  const formations = {
    '4-4-2': [
      { x: 10, y: 50 },
      { x: 20, y: 20 }, { x: 20, y: 40 }, { x: 20, y: 60 }, { x: 20, y: 80 },
      { x: 50, y: 15 }, { x: 50, y: 35 }, { x: 50, y: 65 }, { x: 50, y: 85 },
      { x: 80, y: 35 }, { x: 80, y: 65 }
    ],
    '4-3-3': [
      { x: 10, y: 50 },
      { x: 20, y: 20 }, { x: 20, y: 40 }, { x: 20, y: 60 }, { x: 20, y: 80 },
      { x: 50, y: 30 }, { x: 50, y: 50 }, { x: 50, y: 70 },
      { x: 80, y: 25 }, { x: 80, y: 50 }, { x: 80, y: 75 }
    ],
    '3-5-2': [
      { x: 10, y: 50 },
      { x: 20, y: 30 }, { x: 20, y: 50 }, { x: 20, y: 70 },
      { x: 50, y: 15 }, { x: 50, y: 35 }, { x: 50, y: 50 }, { x: 50, y: 65 }, { x: 50, y: 85 },
      { x: 80, y: 40 }, { x: 80, y: 60 }
    ],
    '4-2-3-1': [
      { x: 10, y: 50 },
      { x: 20, y: 20 }, { x: 20, y: 40 }, { x: 20, y: 60 }, { x: 20, y: 80 },
      { x: 40, y: 40 }, { x: 40, y: 60 },
      { x: 65, y: 25 }, { x: 65, y: 50 }, { x: 65, y: 75 },
      { x: 85, y: 50 }
    ]
  };
  
  const pattern = formations[formation];
  if (!pattern) return;
  
  // Sort players by position
  const priority = { Goalkeeper: 0, Defender: 1, Midfielder: 2, Striker: 3 };
  availablePlayers.sort(function(a, b) {
    return priority[a.position] - priority[b.position];
  });
  
  // Apply positions
  for (let i = 0; i < pattern.length && i < availablePlayers.length; i++) {
    availablePlayers[i].location = 'field';
    availablePlayers[i].xPercent = pattern[i].x;
    availablePlayers[i].yPercent = pattern[i].y;
  }
  
  // Refresh display
  field.innerHTML = '';
  bench.innerHTML = '';
  for (let i = 0; i < playersData.length; i++) {
    createPlayerElement(playersData[i]);
  }
  saveToStorage();
  updateStats();
  updateTacticalInsight();
}

// Clear all players
clearBtn.addEventListener('click', function() {
  if (confirm('Are you sure you want to clear all players? This cannot be undone.')) {
    playersData = [];
    field.innerHTML = '';
    bench.innerHTML = '';
    saveToStorage();
    updateStats();
    updateTacticalInsight();
    showNotification('All players cleared', 'info');
  }
});

// Load saved players on page load
window.addEventListener('DOMContentLoaded', init);

// Export as image
exportBtn.addEventListener('click', function () {
  exportBtn.disabled = true;
  const btnSpan = exportBtn.querySelector('span');
  if (btnSpan) btnSpan.textContent = 'Capturing...';
  
  html2canvas(formationContainer).then(function(canvas) {
    const link = document.createElement('a');
    link.download = 'formation.png';
    link.href = canvas.toDataURL();
    link.click();
    exportBtn.disabled = false;
    if (btnSpan) btnSpan.textContent = 'Capture Formation';
  });
});

// Add new player
playerFormElement.addEventListener('submit', function (event) {
  event.preventDefault();
  const name = document.getElementById('playerName').value.trim();
  const position = document.getElementById('playerPosition').value;
  const country = document.getElementById('playerCountry').value;
  const number = document.getElementById('playerNumber').value;
  
  if (!name || !position || !country) {
    showNotification('All required fields must be filled!', 'error');
    return;
  }

  const newPlayer = {
    id: Date.now(),
    name,
    position,
    country,
    number: number || null,
    xPercent: 0,
    yPercent: 0,
    location: 'bench',
  };
  playersData.push(newPlayer);
  saveToStorage();
  createPlayerElement(newPlayer);
  playerFormElement.reset();
  updateStats();
  updateTacticalInsight();
  showNotification(`${name} has joined your squad!`, 'success');
});

// Create player element
function createPlayerElement(player) {
  const playerEl = document.createElement('div');
  playerEl.className = `player ${player.position.toLowerCase()}`;
  playerEl.setAttribute('data-id', player.id);

  if (player.location === 'field') {
    playerEl.style.position = 'absolute';
    playerEl.style.left = `${player.xPercent}%`;
    playerEl.style.top = `${player.yPercent}%`;
  }

  const numberDisplay = player.number ? `<span class="jersey-number">#${player.number}</span>` : '';
  
  playerEl.innerHTML = `
    ${numberDisplay}
    <p class="player-name" contenteditable="true"><strong>${escapeHtml(player.name)}</strong></p>
    <p class="player-position">(${escapeHtml(player.position)})</p>
    <p class="country" contenteditable="true">${player.country}</p>
    <button class="delete-btn" title="Delete player">❌</button>
  `;

  makeDraggable(playerEl);
  addDeleteButton(playerEl);
  addInlineEditing(playerEl, player.id);

  if (player.location === 'field') {
    field.appendChild(playerEl);
  } else {
    bench.appendChild(playerEl);
  }

  return playerEl;
}

// Add inline editing functionality
function addInlineEditing(playerEl, playerId) {
  const nameEl = playerEl.querySelector('.player-name');
  const countryEl = playerEl.querySelector('.country');
  
  // Edit name
  nameEl.addEventListener('blur', function() {
    const newName = this.textContent.trim();
    if (newName !== '') {
      for (let i = 0; i < playersData.length; i++) {
        if (playersData[i].id === playerId) {
          playersData[i].name = newName;
          saveToStorage();
          break;
        }
      }
    } else {
      for (let i = 0; i < playersData.length; i++) {
        if (playersData[i].id === playerId) {
          this.innerHTML = '<strong>' + escapeHtml(playersData[i].name) + '</strong>';
          break;
        }
      }
    }
  });

  nameEl.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      this.blur();
    }
  });

  countryEl.addEventListener('focus', function() {
    this.style.outline = '2px solid var(--highlight)';
  });

  countryEl.addEventListener('blur', function() {
    this.style.outline = 'none';
  });
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Make player draggable (mouse + touch)
function makeDraggable(playerEl) {
  function startDrag(event, isTouch = false) {
    if (event.target.classList.contains('delete-btn')) return;
    isDragging = true;

    const point = isTouch ? event.touches[0] : event;
    const rect = playerEl.getBoundingClientRect();
    offsetX = point.clientX - rect.left;
    offsetY = point.clientY - rect.top;
    playerEl.style.zIndex = 1000;

    function move(event) {
      const point = isTouch ? event.touches[0] : event;
      const containerRect = field.getBoundingClientRect();

      let x = point.clientX - containerRect.left - offsetX;
      let y = point.clientY - containerRect.top - offsetY;

      x = Math.max(0, Math.min(x, field.clientWidth - playerEl.offsetWidth));
      y = Math.max(0, Math.min(y, field.clientHeight - playerEl.offsetHeight));

      const xPercent = (x / field.clientWidth) * 100;
      const yPercent = (y / field.clientHeight) * 100;

      playerEl.style.left = `${xPercent}%`;
      playerEl.style.top = `${yPercent}%`;

      const benchRect = bench.getBoundingClientRect();
      if (point.clientY >= benchRect.top && point.clientY <= benchRect.bottom) {
        bench.classList.add('hovered');
      } else {
        bench.classList.remove('hovered');
      }
    }

    function end(event) {
      bench.classList.remove('hovered');
      isDragging = false;
      playerEl.style.zIndex = 1;
      const point = isTouch
        ? event.changedTouches
          ? event.changedTouches[0]
          : event.touches[0]
        : event;

      const fieldRect = field.getBoundingClientRect();
      const benchRect = bench.getBoundingClientRect();
      const mouseX = point.clientX;
      const mouseY = point.clientY;

      const id = getPlayerId(playerEl);
      let playerIndex = -1;
      for (let i = 0; i < playersData.length; i++) {
        if (playersData[i].id === id) {
          playerIndex = i;
          break;
        }
      }

      if (
        mouseX >= benchRect.left &&
        mouseX <= benchRect.right &&
        mouseY >= benchRect.top &&
        mouseY <= benchRect.bottom
      ) {
        playerEl.style.position = 'relative';
        playerEl.style.left = '';
        playerEl.style.top = '';
        bench.appendChild(playerEl);
        playersData[playerIndex].location = 'bench';
      } else if (
        mouseX >= fieldRect.left &&
        mouseX <= fieldRect.right &&
        mouseY >= fieldRect.top &&
        mouseY <= fieldRect.bottom
      ) {
        let x = mouseX - fieldRect.left - offsetX;
        let y = mouseY - fieldRect.top - offsetY;

        x = Math.max(0, Math.min(x, field.clientWidth - playerEl.offsetWidth));
        y = Math.max(
          0,
          Math.min(y, field.clientHeight - playerEl.offsetHeight)
        );

        const xPercent = (x / field.clientWidth) * 100;
        const yPercent = (y / field.clientHeight) * 100;

        playerEl.style.left = `${xPercent}%`;
        playerEl.style.top = `${yPercent}%`;
        playerEl.style.position = 'absolute';
        field.appendChild(playerEl);

        playersData[playerIndex].xPercent = xPercent;
        playersData[playerIndex].yPercent = yPercent;
        playersData[playerIndex].location = 'field';
      }

      if (isTouch) {
        document.removeEventListener('touchmove', move);
        document.removeEventListener('touchend', end);
      } else {
        document.removeEventListener('mousemove', move);
        document.removeEventListener('mouseup', end);
      }

      saveToStorage();
      updateStats();
      updateTacticalInsight();
    }

    if (isTouch) {
      document.addEventListener('touchmove', move, { passive: false });
      document.addEventListener('touchend', end);
    } else {
      document.addEventListener('mousemove', move);
      document.addEventListener('mouseup', end);
    }

    if (!isTouch) event.preventDefault();
  }

  playerEl.addEventListener('mousedown', (e) => startDrag(e, false));
  playerEl.addEventListener('touchstart', (e) => startDrag(e, true), {
    passive: false,
  });
}

// Delete player
function addDeleteButton(playerEl) {
  const deleteBtn = playerEl.querySelector('.delete-btn');
  if (deleteBtn) {
    deleteBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      if (confirm('Are you sure you want to delete this player?')) {
        const id = getPlayerId(playerEl);
        playerEl.remove();
        const newPlayers = [];
        for (let i = 0; i < playersData.length; i++) {
          if (playersData[i].id !== id) {
            newPlayers.push(playersData[i]);
          }
        }
        playersData = newPlayers;
        saveToStorage();
        updateStats();
        updateTacticalInsight();
        showNotification('Player removed from squad', 'info');
      }
    });
  }
}

// Zoom functionality
zoomInBtn.addEventListener('click', function() {
  if (currentZoom < 2) {
    currentZoom = Math.min(2, currentZoom + 0.1);
    applyZoom(currentZoom);
  }
});

zoomOutBtn.addEventListener('click', function() {
  if (currentZoom > 0.5) {
    currentZoom = Math.max(0.5, currentZoom - 0.1);
    applyZoom(currentZoom);
  }
});

resetZoomBtn.addEventListener('click', function() {
  currentZoom = 1;
  applyZoom(currentZoom);
});

function applyZoom(zoom) {
  fieldWrapper.style.transform = `scale(${zoom})`;
  fieldWrapper.style.transformOrigin = 'center top';
  zoomLevelDisplay.textContent = `${Math.round(zoom * 100)}%`;
  localStorage.setItem('zoomLevel', zoom.toString());
}

// Helpers
function getPlayerId(playerEl) {
  return parseInt(playerEl.getAttribute('data-id'));
}

function saveToStorage() {
  localStorage.setItem('players', JSON.stringify(playersData));
}

// Notification system
function showNotification(message, type = 'info') {
  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  notification.textContent = message;
  document.body.appendChild(notification);
  
  setTimeout(() => {
    notification.classList.add('show');
  }, 10);
  
  setTimeout(() => {
    notification.classList.remove('show');
    setTimeout(() => notification.remove(), 300);
  }, 3000);
}

// theme changer feature
const themeToggle = document.getElementById('themeToggle');

// Load saved theme
if (localStorage.getItem('theme') === 'light') {
  document.body.classList.add('light-theme');
  const icon = themeToggle.querySelector('i');
  const text = themeToggle.querySelector('.btn-text');
  if (icon) icon.className = 'fas fa-sun';
  if (text) text.textContent = 'Light Mode';
}

// Toggle on click
themeToggle.addEventListener('click', function() {
  document.body.classList.toggle('light-theme');
  const isLight = document.body.classList.contains('light-theme');
  const icon = themeToggle.querySelector('i');
  const text = themeToggle.querySelector('.btn-text');
  
  if (icon) {
    icon.className = isLight ? 'fas fa-sun' : 'fas fa-moon';
  }
  if (text) {
    text.textContent = isLight ? 'Light Mode' : 'Dark Mode';
  }
  localStorage.setItem('theme', isLight ? 'light' : 'dark');
});
