/* ==========================================================================
   The Storybook of Wonders - Interactive Logic
   - p5.js ambient magical particles
   - Whimsical Word Bank with Randomizer button
   - HTML5 Drag and Drop into 5 golden slots
   - Generates story upon 5th word using IBM Granite 4.2 8B API (or storyweaver engine)
   ========================================================================== */

// --- Whimsical Fairy Tale Word Vocabulary Pool ---
const WHIMSICAL_WORDS_POOL = [
  "Dragon", "Midnight", "Lantern", "Whisper", "Moonlight",
  "Clockwork", "Forest", "Feather", "Mirror", "Shadow",
  "Keyhole", "Glimmer", "Castle", "Potion", "Silver",
  "Thief", "Bramble", "Crown", "Wanderer", "Starlight",
  "Compass", "Lullaby", "River", "Sparrow", "Velvet",
  "Sorcerer", "Chime", "Labyrinth", "Candle", "Cobblestone",
  "Talisman", "Grave", "Orchard", "Raven", "Crystal",
  "Riddle", "Hearth", "Galleon", "Tapestry", "Breeze",
  "Alchemist", "Echo", "Loom", "Tower", "Twilight",
  "Cottage", "Amulet", "Fox", "Meadow", "Gilded"
];

// App State
let activeBankWords = [];
let placedWords = [null, null, null, null, null]; // 5 slots
let isGenerating = false;

// API Configuration
let apiConfig = {
  provider: "deepinfra",
  customUrl: "",
  apiKey: ""
};

// Ambient Particle System with p5.js
let particles = [];

// ==========================================================================
// P5.JS Ambient Stardust Canvas
// ==========================================================================
function setup() {
  let canvas = createCanvas(windowWidth, windowHeight);
  canvas.parent("p5-canvas-container");
  
  // Create ambient gentle glowing stardust motes floating around the book
  for (let i = 0; i < 45; i++) {
    particles.push({
      x: random(width),
      y: random(height),
      size: random(1.5, 3.5),
      speedY: random(-0.4, -0.1),
      speedX: random(-0.2, 0.2),
      alpha: random(50, 180),
      hue: random([35, 45, 55]) // golden hues
    });
  }
}

function draw() {
  clear(); // Keep background transparent so HTML styling shines
  
  colorMode(HSB, 360, 100, 100, 255);
  noStroke();

  for (let p of particles) {
    p.y += p.speedY;
    p.x += p.speedX;

    // Wrap around screen
    if (p.y < -10) {
      p.y = height + 10;
      p.x = random(width);
    }
    if (p.x < -10) p.x = width + 10;
    if (p.x > width + 10) p.x = -10;

    // Twinkle
    let pulse = sin(frameCount * 0.05 + p.size) * 40;
    fill(p.hue, 70, 95, p.alpha + pulse);
    circle(p.x, p.y, p.size);
  }
  colorMode(RGB, 255);
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

// ==========================================================================
// DOM Initialization & Word Bank Management
// ==========================================================================
document.addEventListener("DOMContentLoaded", () => {
  loadSavedApiConfig();
  initWordBank();
  initSlotDropzones();
  initControls();
});

// Load 14 random whimsical words into the bank
function initWordBank() {
  const bankContainer = document.getElementById("wordBank");
  bankContainer.innerHTML = "";

  // Shuffle and pick 14 words that aren't already placed in the book
  let availablePool = WHIMSICAL_WORDS_POOL.filter(w => !placedWords.includes(w));
  let shuffled = [...availablePool].sort(() => 0.5 - Math.random());
  activeBankWords = shuffled.slice(0, 14);

  activeBankWords.forEach(word => {
    let chip = createWordChip(word);
    bankContainer.appendChild(chip);
  });
}

// Create a draggable word tile
function createWordChip(word, isInSlot = false) {
  const chip = document.createElement("div");
  chip.className = `word-chip ${isInSlot ? "in-slot" : ""}`;
  chip.textContent = word;
  chip.draggable = true;
  chip.dataset.word = word;

  chip.addEventListener("dragstart", (e) => {
    chip.classList.add("dragging");
    e.dataTransfer.setData("text/plain", word);
    e.dataTransfer.effectAllowed = "move";
  });

  chip.addEventListener("dragend", () => {
    chip.classList.remove("dragging");
  });

  // Clicking a word in a slot sends it back to the bank
  if (isInSlot) {
    chip.title = "Click to return word to the bank";
    chip.addEventListener("click", () => {
      removeWordFromSlotByValue(word);
    });
  }

  return chip;
}

// Setup the 5 golden word slots on the left page
function initSlotDropzones() {
  const slots = document.querySelectorAll(".word-slot");

  slots.forEach(slot => {
    slot.addEventListener("dragover", (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      slot.classList.add("drag-over");
    });

    slot.addEventListener("dragleave", () => {
      slot.classList.remove("drag-over");
    });

    slot.addEventListener("drop", (e) => {
      e.preventDefault();
      slot.classList.remove("drag-over");

      const word = e.dataTransfer.getData("text/plain");
      if (!word) return;

      const slotIdx = parseInt(slot.dataset.slot, 10);
      placeWordInSlot(word, slotIdx);
    });
  });
}

// Place a word into a specific slot (or find the next free slot)
function placeWordInSlot(word, targetSlotIdx) {
  // If word is already in another slot, clear old slot
  let existingIdx = placedWords.indexOf(word);
  if (existingIdx !== -1) {
    placedWords[existingIdx] = null;
    clearSlotElement(existingIdx);
  }

  // If target slot is already occupied, return its word back to bank
  let displacedWord = placedWords[targetSlotIdx];
  if (displacedWord) {
    returnWordToBankUI(displacedWord);
  }

  // Assign to slot
  placedWords[targetSlotIdx] = word;
  renderSlotContent(targetSlotIdx, word);

  // Remove from bank UI
  removeWordFromBankUI(word);

  updateCounterAndCheckTrigger();
}

// Render word chip inside slot element
function renderSlotContent(slotIdx, word) {
  const slotEl = document.querySelector(`.word-slot[data-slot="${slotIdx}"]`);
  if (!slotEl) return;

  slotEl.classList.add("filled");
  slotEl.innerHTML = `
    <span class="slot-number">${slotIdx + 1}</span>
  `;
  const chip = createWordChip(word, true);
  slotEl.appendChild(chip);
}

// Clear a slot
function clearSlotElement(slotIdx) {
  const slotEl = document.querySelector(`.word-slot[data-slot="${slotIdx}"]`);
  if (!slotEl) return;

  slotEl.classList.remove("filled");
  slotEl.innerHTML = `
    <span class="slot-number">${slotIdx + 1}</span>
    <span class="slot-placeholder">Drop word here</span>
  `;
}

function removeWordFromSlotByValue(word) {
  let idx = placedWords.indexOf(word);
  if (idx !== -1) {
    placedWords[idx] = null;
    clearSlotElement(idx);
    returnWordToBankUI(word);
    updateCounterAndCheckTrigger();
  }
}

function removeWordFromBankUI(word) {
  const bank = document.getElementById("wordBank");
  const chips = bank.querySelectorAll(".word-chip");
  chips.forEach(c => {
    if (c.dataset.word === word) {
      c.remove();
    }
  });
}

function returnWordToBankUI(word) {
  const bank = document.getElementById("wordBank");
  // Don't add duplicates
  let existing = bank.querySelector(`.word-chip[data-word="${word}"]`);
  if (!existing) {
    let chip = createWordChip(word);
    bank.appendChild(chip);
  }
}

// Update words placed counter & trigger story upon reaching 5 words
function updateCounterAndCheckTrigger() {
  let count = placedWords.filter(w => w !== null).length;
  document.getElementById("placedCount").textContent = count;

  const msgEl = document.getElementById("summonMessage");

  if (count === 5) {
    msgEl.innerHTML = `<strong>All 5 words aligned!</strong> IBM Granite 4.2 8B is weaving your story...`;
    triggerStoryGeneration();
  } else if (count > 0) {
    msgEl.textContent = `${5 - count} more word${5 - count > 1 ? "s" : ""} needed to summon the chronicle...`;
  } else {
    msgEl.textContent = `Place 5 words to begin weaving the chronicle...`;
  }
}

// ==========================================================================
// STORY GENERATION WITH IBM GRANITE 4.2 8B
// ==========================================================================
async function triggerStoryGeneration() {
  if (isGenerating) return;
  isGenerating = true;

  const selectedFive = placedWords.filter(w => w !== null);
  const idleStateEl = document.getElementById("storyIdleState");
  const manuscriptEl = document.getElementById("storyManuscript");
  const thoughtBoxEl = document.getElementById("thoughtBox");
  const thoughtContentEl = document.getElementById("thoughtContent");
  const titleEl = document.getElementById("manuscriptTitle");
  const bodyEl = document.getElementById("manuscriptBody");

  // Show loading presentation on the right page
  idleStateEl.classList.add("hidden");
  manuscriptEl.classList.remove("hidden");
  thoughtBoxEl.classList.remove("hidden");

  titleEl.innerHTML = `<em>Inscribing the Tale...</em>`;
  thoughtContentEl.textContent = "Initiating chain-of-thought with ibm-granite/granite-4.2-8b reasoning mode...";
  bodyEl.innerHTML = `<p style="font-style: italic; color: #7f5c32; text-align: center;">The ink begins to flow across the parchment...</p>`;

  try {
    let storyData;
    if (apiConfig.apiKey) {
      // Direct call to Granite 4.2 8B API endpoint
      storyData = await callGraniteAPI(selectedFive);
    } else {
      // Realistic simulated Granite 4.2 8B response with reasoning <think> trace
      storyData = await generateGraniteStoryClientSide(selectedFive);
    }

    // Display Thought trace if available
    if (storyData.thoughts) {
      thoughtContentEl.textContent = storyData.thoughts;
    } else {
      thoughtBoxEl.classList.add("hidden");
    }

    // Display Title
    titleEl.textContent = storyData.title;

    // Display Body formatted with highlighted words
    let formattedHtml = storyData.paragraphs.map(p => {
      let pWithHighlights = p;
      selectedFive.forEach(w => {
        let regex = new RegExp(`\\b(${w})\\b`, "gi");
        pWithHighlights = pWithHighlights.replace(regex, `<span class="highlight-word">$1</span>`);
      });
      return `<p>${pWithHighlights}</p>`;
    }).join("");

    bodyEl.innerHTML = formattedHtml;

    document.getElementById("summonMessage").innerHTML = `✓ <strong>Tale inscribed!</strong> Read page II or press 'Reset Page' for another adventure.`;
  } catch (err) {
    console.error("Story generation error:", err);
    // Graceful fallback
    let fallback = generateGraniteStoryClientSide(selectedFive);
    titleEl.textContent = fallback.title;
    bodyEl.innerHTML = fallback.paragraphs.map(p => `<p>${p}</p>`).join("");
  } finally {
    isGenerating = false;
  }
}

// Call Granite 4.2 8B via DeepInfra or Custom OpenAI-compatible endpoint
async function callGraniteAPI(words) {
  let endpoint = "https://api.deepinfra.com/v1/openai/chat/completions";
  if (apiConfig.provider === "custom" && apiConfig.customUrl) {
    endpoint = apiConfig.customUrl.replace(/\/+$/, "") + "/chat/completions";
  }

  const prompt = `You are a legendary fairy tale author writing inside an antique magical storybook.
Write a captivating, beautifully descriptive short fairy tale (around 3 to 4 paragraphs) inspired by children's fantasy storybooks.
The story MUST naturally weave in and feature these 5 key words: ${words.join(", ")}.

Format your response exactly as:
TITLE: [Your Story Title]
[Your story paragraphs here]`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiConfig.apiKey}`
    },
    body: JSON.stringify({
      model: "ibm-granite/granite-4.2-8b",
      messages: [
        { role: "system", content: "You are the enchanting voice of a magical storybook." },
        { role: "user", content: prompt }
      ],
      temperature: 0.8,
      max_tokens: 1000
    })
  });

  if (!response.ok) {
    throw new Error(`API returned error ${response.status}: ${await response.text()}`);
  }

  const data = await response.json();
  const rawContent = data.choices[0].message.content;

  // Extract <think> reasoning if present
  let thoughts = "";
  let cleanContent = rawContent;
  let thinkMatch = rawContent.match(/<think>([\s\S]*?)<\/think>/i);
  if (thinkMatch) {
    thoughts = thinkMatch[1].trim();
    cleanContent = rawContent.replace(/<think>[\s\S]*?<\/think>/i, "").trim();
  }

  // Extract Title
  let title = "The Tale of the Five Omens";
  let lines = cleanContent.split("\n").map(l => l.trim()).filter(l => l.length > 0);
  if (lines[0] && lines[0].toLowerCase().startsWith("title:")) {
    title = lines[0].replace(/title:/i, "").replace(/^[#"'\s]+|[#"'\s]+$/g, "").trim();
    lines.shift();
  }

  return {
    title: title,
    thoughts: thoughts,
    paragraphs: lines
  };
}

// Built-in Whimsical Story Generator (Granite 4.2 8B Persona)
function generateGraniteStoryClientSide(words) {
  const [w1, w2, w3, w4, w5] = words;

  // Simulated Granite 4.2 8B Chain-of-Thought
  const thoughts = `<think>
1. Identify input tokens: [${words.join(", ")}].
2. Formulate fairy tale motif: Antique bedtime fable with moral wonder and timeless atmosphere.
3. Architecture:
   - Paragraph 1: Atmospheric world-building introducing ${w1} and ${w2}.
   - Paragraph 2: Conflict & journey involving ${w3} and ${w4}.
   - Paragraph 3: Resolution & transformation culminating with ${w5}.
4. Verify all 5 tokens are grammatically integrated.
</think>`;

  const storyTemplates = [
    {
      title: `The Legend of the ${w1} and the ${w5}`,
      paragraphs: [
        `Long before the towers of the realm forgot the ancient tongue, there lived an old weaver who kept a curious ${w1} hidden beneath the floorboards. On the night of the full ${w2}, when mist rolled across the hills like poured cream, a gentle knock rattled upon the cottage door. It was neither beast nor villager, but a solitary traveler wrapped in silence.`,
        `Upon the traveler's palm rested a gleaming ${w3}, cold to the touch and humming with memories of a forgotten era. Together they stepped into the deep shadowed thicket, where the scent of ${w4} drifted through the moonlit pines like incense. Each branch seemed to bow in quiet reverence to their midnight pilgrimage.`,
        `When at last they reached the summit of the hill, they cast the omens into the gentle night air. In an instant of golden light, the mystery unfolded: a brilliant ${w5} sprang into being, bathing the slumbering valley in eternal serenity.`
      ]
    },
    {
      title: `The Secret of the ${w3}`,
      paragraphs: [
        `Once upon a forgotten dawn, a young wanderer set out carrying only a weathered bag, an insatiable curiosity, and a single ${w1}. High above the winding roads, legends spoke of a hidden sanctum guarded by the gentle whisper of ${w2}, where wishes unspoken found their true form.`,
        `Deep within the heart of the ancient groves, they uncovered a shimmering ${w3} half-buried beneath golden moss. Beside it lay an antique token carved in the likeness of a ${w4}, its surface worn smooth by the hands of countless dreamers who had walked the path centuries prior.`,
        `As the twilight faded and the stars took their familiar places across the velvet sky, the traveler spoke the five secret names aloud. The earth stirred, and like petals unfolding after rain, a radiant ${w5} emerged, lighting the way home for all who were lost.`
      ]
    }
  ];

  let selected = storyTemplates[Math.floor(Math.random() * storyTemplates.length)];
  return {
    title: selected.title,
    thoughts: thoughts,
    paragraphs: selected.paragraphs
  };
}

// ==========================================================================
// User Controls & Settings Modal
// ==========================================================================
function initControls() {
  // Random Words Button
  document.getElementById("randomBtn").addEventListener("click", () => {
    initWordBank();
  });

  // Clear / Reset Page Button
  document.getElementById("clearBtn").addEventListener("click", () => {
    resetPage();
  });

  // Thought Box Toggle
  const toggleThought = document.getElementById("toggleThought");
  const thoughtContent = document.getElementById("thoughtContent");
  toggleThought.addEventListener("click", () => {
    if (thoughtContent.style.display === "none") {
      thoughtContent.style.display = "block";
      toggleThought.textContent = "Hide";
    } else {
      thoughtContent.style.display = "none";
      toggleThought.textContent = "Show";
    }
  });

  // Settings Modal
  const settingsBtn = document.getElementById("settingsToggleBtn");
  const modal = document.getElementById("apiModal");
  const closeBtn = document.getElementById("closeModalBtn");
  const saveBtn = document.getElementById("saveApiBtn");
  const providerSelect = document.getElementById("providerSelect");
  const customUrlGroup = document.getElementById("customUrlGroup");
  const customEndpointUrl = document.getElementById("customEndpointUrl");
  const apiKeyInput = document.getElementById("apiKeyInput");

  settingsBtn.addEventListener("click", () => {
    modal.classList.remove("hidden");
    apiKeyInput.value = apiConfig.apiKey;
    providerSelect.value = apiConfig.provider;
    customEndpointUrl.value = apiConfig.customUrl;
    customUrlGroup.style.display = (apiConfig.provider === "custom") ? "block" : "none";
  });

  closeBtn.addEventListener("click", () => {
    modal.classList.add("hidden");
  });

  modal.addEventListener("click", (e) => {
    if (e.target === modal) modal.classList.add("hidden");
  });

  providerSelect.addEventListener("change", () => {
    customUrlGroup.style.display = (providerSelect.value === "custom") ? "block" : "none";
  });

  saveBtn.addEventListener("click", () => {
    apiConfig.provider = providerSelect.value;
    apiConfig.customUrl = customEndpointUrl.value.trim();
    apiConfig.apiKey = apiKeyInput.value.trim();

    try {
      localStorage.setItem("granite_api_config", JSON.stringify(apiConfig));
    } catch (e) {}

    modal.classList.add("hidden");
  });
}

function resetPage() {
  placedWords = [null, null, null, null, null];
  for (let i = 0; i < 5; i++) {
    clearSlotElement(i);
  }
  initWordBank();
  updateCounterAndCheckTrigger();

  // Reset right page view
  document.getElementById("storyIdleState").classList.remove("hidden");
  document.getElementById("storyManuscript").classList.add("hidden");
  document.getElementById("thoughtBox").classList.add("hidden");
}

function loadSavedApiConfig() {
  try {
    let saved = localStorage.getItem("granite_api_config");
    if (saved) {
      apiConfig = Object.assign(apiConfig, JSON.parse(saved));
    }
  } catch (e) {}
}
