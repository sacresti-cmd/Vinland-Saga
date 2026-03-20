const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const ui = {
  heroSelectPanel: document.getElementById("heroSelectPanel"),
  characterCards: document.getElementById("characterCards"),
  startBtn: document.getElementById("startBtn"),
  hud: document.getElementById("hud"),
  gameArea: document.getElementById("gameArea"),
  questList: document.getElementById("questList"),
  inventoryList: document.getElementById("inventoryList"),
  log: document.getElementById("log"),
  hpBar: document.getElementById("hpBar"),
  hpText: document.getElementById("hpText"),
  xpBar: document.getElementById("xpBar"),
  xpText: document.getElementById("xpText"),
  levelText: document.getElementById("levelText"),
  goldText: document.getElementById("goldText"),
  weaponText: document.getElementById("weaponText"),
  skinText: document.getElementById("skinText"),
  heroName: document.getElementById("heroName"),
  dialogModal: document.getElementById("dialogModal"),
  dialogTitle: document.getElementById("dialogTitle"),
  dialogBody: document.getElementById("dialogBody"),
  dialogActions: document.getElementById("dialogActions"),
  shopModal: document.getElementById("shopModal"),
  shopItems: document.getElementById("shopItems"),
  openShopBtn: document.getElementById("openShopBtn"),
  closeShopBtn: document.getElementById("closeShopBtn"),
};

const archetypes = [
  {
    id: "thorfinn",
    name: "Thorfinn (Wanderer)",
    desc: "Fast striker with high critical chance and low armor.",
    baseHp: 105,
    attack: 13,
    speed: 2.3,
    color: "#22d3ee",
    bonus: { crit: 0.2 },
  },
  {
    id: "canute",
    name: "Canute (Strategist)",
    desc: "Balanced fighter with diplomacy bonuses for better quest rewards.",
    baseHp: 120,
    attack: 10,
    speed: 1.95,
    color: "#facc15",
    bonus: { rewardBoost: 0.25 },
  },
  {
    id: "thorkell",
    name: "Thorkell (Berserker)",
    desc: "Huge durability and heavy hits, but slower movement.",
    baseHp: 155,
    attack: 16,
    speed: 1.65,
    color: "#fb7185",
    bonus: { fury: 0.15 },
  },
];

const regions = [
  { x: 0, y: 0, w: 520, h: 260, name: "Icelandic Farmstead", color: "#1d4ed8" },
  { x: 520, y: 0, w: 580, h: 280, name: "Royal Fields", color: "#16a34a" },
  { x: 0, y: 260, w: 450, h: 380, name: "Village Belt", color: "#22c55e" },
  { x: 450, y: 280, w: 650, h: 360, name: "War Coast", color: "#7c2d12" },
];

const npcs = [
  {
    id: "n1",
    name: "Leif the Scout",
    x: 200,
    y: 130,
    quest: {
      id: "wolves",
      title: "Shadows in the Snow",
      desc: "Wolves stalk the roads. Defeat 4 raiders posing as beasts.",
      target: "raider",
      count: 4,
      xp: 70,
      gold: 48,
      item: "Fur Mantle",
    },
  },
  {
    id: "n2",
    name: "Village Elder",
    x: 780,
    y: 110,
    quest: {
      id: "grain",
      title: "Peaceful Harvest",
      desc: "Protect workers by defeating 3 brigands near the fields.",
      target: "brigand",
      count: 3,
      xp: 50,
      gold: 35,
      item: "Runed Charm",
    },
  },
  {
    id: "n3",
    name: "Runaway Sailor",
    x: 330,
    y: 460,
    quest: {
      id: "coast",
      title: "Broken Oaths",
      desc: "Defeat 2 elite huskarls at the War Coast.",
      target: "huskarl",
      count: 2,
      xp: 110,
      gold: 80,
      item: "Jomsviking Crest",
    },
  },
];

const shopCatalog = [
  { id: "ironSword", name: "Iron Sword", type: "weapon", cost: 60, attack: 4 },
  { id: "danishAxe", name: "Danish Axe", type: "weapon", cost: 95, attack: 7 },
  { id: "warPaint", name: "War Paint Skin", type: "skin", cost: 45, skin: "War Paint" },
  { id: "royalCape", name: "Royal Cape Skin", type: "skin", cost: 70, skin: "Royal Cape" },
  { id: "sageStone", name: "Sage Stone", type: "booster", cost: 80, xpBoost: 0.15 },
  { id: "heartTonic", name: "Heart Tonic", type: "booster", cost: 40, hpBoost: 18 },
];

const enemies = [];
const keys = new Set();
let player;
let selectedArchetype = archetypes[0];
let gameStarted = false;
let last = 0;
let daytime = 0;
let cam = { x: 0, y: 0 };

function buildCharacterCards() {
  archetypes.forEach((archetype) => {
    const card = document.createElement("button");
    card.className = "character-card";
    if (archetype.id === selectedArchetype.id) card.classList.add("active");
    card.innerHTML = `<strong>${archetype.name}</strong><p>${archetype.desc}</p><small>HP ${archetype.baseHp} • ATK ${archetype.attack} • SPD ${archetype.speed}</small>`;
    card.onclick = () => {
      selectedArchetype = archetype;
      document.querySelectorAll(".character-card").forEach((el) => el.classList.remove("active"));
      card.classList.add("active");
    };
    ui.characterCards.appendChild(card);
  });
}

function initPlayer() {
  player = {
    x: 160,
    y: 200,
    radius: 14,
    name: selectedArchetype.name,
    level: 1,
    xp: 0,
    nextXp: 100,
    hp: selectedArchetype.baseHp,
    maxHp: selectedArchetype.baseHp,
    attack: selectedArchetype.attack,
    speed: selectedArchetype.speed,
    gold: 90,
    weapon: "Rusty Dagger",
    skin: "Default",
    inventory: ["Bread", "Map Fragment"],
    quests: [],
    questProgress: {},
    bonus: { ...selectedArchetype.bonus, xpBoost: 0 },
  };
}

function spawnEnemies() {
  enemies.length = 0;
  const templates = [
    { type: "raider", hp: 38, attack: 8, color: "#fb7185" },
    { type: "brigand", hp: 32, attack: 7, color: "#f97316" },
    { type: "huskarl", hp: 56, attack: 10, color: "#ef4444" },
  ];
  for (let i = 0; i < 14; i += 1) {
    const template = templates[i % templates.length];
    enemies.push({
      id: `enemy-${i}`,
      ...template,
      maxHp: template.hp,
      x: 130 + Math.random() * 860,
      y: 100 + Math.random() * 460,
      radius: 12,
      alive: true,
      wander: Math.random() * Math.PI * 2,
    });
  }
}

function logEvent(message) {
  const row = document.createElement("p");
  row.textContent = `• ${message}`;
  ui.log.prepend(row);
  while (ui.log.children.length > 24) ui.log.lastChild.remove();
}

function updateHUD() {
  ui.heroName.textContent = player.name;
  ui.levelText.textContent = String(player.level);
  ui.goldText.textContent = String(player.gold);
  ui.weaponText.textContent = player.weapon;
  ui.skinText.textContent = player.skin;
  ui.hpText.textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`;
  ui.xpText.textContent = `${player.xp} / ${player.nextXp}`;
  ui.hpBar.style.width = `${(player.hp / player.maxHp) * 100}%`;
  ui.xpBar.style.width = `${(player.xp / player.nextXp) * 100}%`;

  ui.inventoryList.innerHTML = "";
  player.inventory.slice(-8).forEach((entry) => {
    const li = document.createElement("li");
    li.textContent = entry;
    ui.inventoryList.appendChild(li);
  });

  ui.questList.innerHTML = "";
  if (!player.quests.length) {
    const li = document.createElement("li");
    li.textContent = "No active quests. Talk to strangers in villages.";
    ui.questList.appendChild(li);
  } else {
    player.quests.forEach((quest) => {
      const progress = player.questProgress[quest.id] || 0;
      const li = document.createElement("li");
      li.textContent = `${quest.title}: ${progress}/${quest.count}`;
      ui.questList.appendChild(li);
    });
  }
}

function gainXp(amount) {
  const boosted = Math.floor(amount * (1 + (player.bonus.xpBoost || 0)));
  player.xp += boosted;
  logEvent(`Gained ${boosted} XP.`);
  while (player.xp >= player.nextXp) {
    player.xp -= player.nextXp;
    player.level += 1;
    player.nextXp = Math.floor(player.nextXp * 1.26);
    player.maxHp += 16;
    player.hp = player.maxHp;
    player.attack += 2;
    player.gold += 25;
    logEvent(`Level up! You are now level ${player.level}.`);
  }
}

function completeQuest(quest) {
  gainXp(quest.xp);
  const bonusGold = Math.floor(quest.gold * (1 + (player.bonus.rewardBoost || 0)));
  player.gold += bonusGold;
  player.inventory.push(quest.item);
  player.quests = player.quests.filter((q) => q.id !== quest.id);
  delete player.questProgress[quest.id];
  logEvent(`Quest complete: ${quest.title}. +${bonusGold} gold, item: ${quest.item}.`);
}

function acceptQuest(quest) {
  if (player.quests.find((q) => q.id === quest.id)) {
    logEvent(`You already accepted: ${quest.title}.`);
    return;
  }
  player.quests.push(quest);
  player.questProgress[quest.id] = 0;
  logEvent(`Quest accepted: ${quest.title}.`);
}

function attemptAttack() {
  const target = enemies.find((enemy) => enemy.alive && distance(player, enemy) < 48);
  if (!target) return;

  const critChance = player.bonus.crit || 0;
  const crit = Math.random() < critChance;
  const fury = player.bonus.fury && player.hp < player.maxHp * 0.35 ? player.bonus.fury : 0;
  const damage = Math.floor(player.attack * (crit ? 1.8 : 1) * (1 + fury));
  target.hp -= damage;
  logEvent(`${crit ? "Critical" : "Hit"}! ${target.type} took ${damage} damage.`);

  if (target.hp <= 0) {
    target.alive = false;
    gainXp(22);
    player.gold += 9;
    logEvent(`Defeated ${target.type}. +9 gold.`);
    player.quests.forEach((quest) => {
      if (quest.target === target.type) {
        player.questProgress[quest.id] += 1;
        if (player.questProgress[quest.id] >= quest.count) completeQuest(quest);
      }
    });
  }
}

function interact() {
  const npc = npcs.find((n) => distance(player, n) < 56);
  if (!npc) return;
  openDialog(npc);
}

function openDialog(npc) {
  ui.dialogModal.classList.remove("hidden");
  ui.dialogTitle.textContent = npc.name;
  const already = player.quests.find((q) => q.id === npc.quest.id);
  const done = player.inventory.includes(npc.quest.item);
  ui.dialogBody.textContent = done
    ? `You already resolved "${npc.quest.title}". The roads are safer thanks to you.`
    : npc.quest.desc;
  ui.dialogActions.innerHTML = "";

  if (!already && !done) {
    const accept = document.createElement("button");
    accept.textContent = "Accept Quest";
    accept.onclick = () => {
      acceptQuest(npc.quest);
      closeDialog();
    };
    ui.dialogActions.appendChild(accept);
  }

  const close = document.createElement("button");
  close.textContent = "Leave";
  close.onclick = closeDialog;
  ui.dialogActions.appendChild(close);
}

function closeDialog() {
  ui.dialogModal.classList.add("hidden");
}

function openShop() {
  ui.shopModal.classList.remove("hidden");
  ui.shopItems.innerHTML = "";
  shopCatalog.forEach((item) => {
    const row = document.createElement("div");
    row.className = "shop-row";
    const label = document.createElement("div");
    label.innerHTML = `<strong>${item.name}</strong><br/><small>${item.type.toUpperCase()} • ${item.cost} gold</small>`;

    const buy = document.createElement("button");
    buy.textContent = "Buy";
    buy.onclick = () => purchase(item);

    row.append(label, buy);
    ui.shopItems.appendChild(row);
  });
}

function purchase(item) {
  if (player.gold < item.cost) {
    logEvent(`Not enough gold for ${item.name}.`);
    return;
  }

  player.gold -= item.cost;
  if (item.type === "weapon") {
    player.attack += item.attack;
    player.weapon = item.name;
    logEvent(`Purchased ${item.name}. Attack increased by ${item.attack}.`);
  }
  if (item.type === "skin") {
    player.skin = item.skin;
    logEvent(`Skin changed to ${item.skin}.`);
  }
  if (item.type === "booster") {
    if (item.xpBoost) player.bonus.xpBoost += item.xpBoost;
    if (item.hpBoost) {
      player.maxHp += item.hpBoost;
      player.hp += item.hpBoost;
    }
    logEvent(`Used ${item.name}.`);
  }

  player.inventory.push(item.name);
  updateHUD();
}

function update(delta) {
  if (!gameStarted) return;
  daytime += delta * 0.000025;

  const vx = (keys.has("ArrowRight") || keys.has("d") ? 1 : 0) - (keys.has("ArrowLeft") || keys.has("a") ? 1 : 0);
  const vy = (keys.has("ArrowDown") || keys.has("s") ? 1 : 0) - (keys.has("ArrowUp") || keys.has("w") ? 1 : 0);

  const magnitude = Math.hypot(vx, vy) || 1;
  player.x += (vx / magnitude) * player.speed;
  player.y += (vy / magnitude) * player.speed;

  player.x = clamp(player.x, 30, 1070);
  player.y = clamp(player.y, 30, 610);

  enemies.forEach((enemy) => {
    if (!enemy.alive) return;
    enemy.wander += (Math.random() - 0.5) * 0.25;
    enemy.x += Math.cos(enemy.wander) * 0.45;
    enemy.y += Math.sin(enemy.wander) * 0.45;

    enemy.x = clamp(enemy.x, 30, 1070);
    enemy.y = clamp(enemy.y, 30, 610);

    if (distance(enemy, player) < 44) {
      player.hp -= enemy.attack * 0.015;
      if (player.hp <= 0) {
        player.hp = player.maxHp;
        player.gold = Math.max(0, player.gold - 30);
        player.x = 120;
        player.y = 120;
        logEvent("You fell in battle and woke up at camp. Lost 30 gold.");
      }
    }
  });

  if (Math.random() < 0.0017 && enemies.filter((e) => e.alive).length < 12) {
    spawnEnemies();
    logEvent("Fresh enemies emerged across the roads.");
  }

  cam.x += (player.x - cam.x) * 0.08;
  cam.y += (player.y - cam.y) * 0.08;
  updateHUD();
}

function draw() {
  if (!gameStarted) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawMap();
  drawNpcs();
  drawEnemies();
  drawPlayer();
  drawDarknessOverlay();
}

function drawMap() {
  regions.forEach((region) => {
    ctx.fillStyle = region.color;
    ctx.globalAlpha = 0.56;
    ctx.fillRect(region.x, region.y, region.w, region.h);
  });
  ctx.globalAlpha = 1;

  ctx.strokeStyle = "rgba(2, 6, 23, 0.35)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= canvas.width; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y <= canvas.height; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(15, 23, 42, 0.8)";
  ctx.font = "14px sans-serif";
  regions.forEach((region) => {
    ctx.fillText(region.name, region.x + 12, region.y + 22);
  });
}

function drawPlayer() {
  ctx.beginPath();
  ctx.fillStyle = selectedArchetype.color;
  ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#e2e8f0";
  ctx.font = "12px sans-serif";
  ctx.fillText(player.name.split("(")[0].trim(), player.x - 26, player.y - 20);
}

function drawNpcs() {
  npcs.forEach((npc) => {
    ctx.beginPath();
    ctx.fillStyle = "#fde047";
    ctx.arc(npc.x, npc.y, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0f172a";
    ctx.fillText("!", npc.x - 3, npc.y + 4);
    ctx.fillStyle = "#e2e8f0";
    ctx.fillText(npc.name, npc.x - 30, npc.y - 18);
  });
}

function drawEnemies() {
  enemies.forEach((enemy) => {
    if (!enemy.alive) return;
    ctx.beginPath();
    ctx.fillStyle = enemy.color;
    ctx.arc(enemy.x, enemy.y, enemy.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(enemy.x - 13, enemy.y - 18, 26, 5);
    ctx.fillStyle = "#fb7185";
    ctx.fillRect(enemy.x - 13, enemy.y - 18, 26 * (enemy.hp / enemy.maxHp), 5);
  });
}

function drawDarknessOverlay() {
  const darkFactor = (Math.sin(daytime) + 1) / 2;
  const alpha = 0.12 + darkFactor * 0.32;
  ctx.fillStyle = `rgba(2, 6, 23, ${alpha})`;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const gradient = ctx.createRadialGradient(player.x, player.y, 40, player.x, player.y, 220);
  gradient.addColorStop(0, "rgba(125, 211, 252, 0.0)");
  gradient.addColorStop(1, `rgba(2, 6, 23, ${0.35 + alpha})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function loop(ts) {
  const delta = ts - last;
  last = ts;
  update(delta);
  draw();
  requestAnimationFrame(loop);
}

function beginGame() {
  initPlayer();
  spawnEnemies();
  ui.heroSelectPanel.classList.add("hidden");
  ui.hud.classList.remove("hidden");
  ui.gameArea.classList.remove("hidden");
  gameStarted = true;
  logEvent("Journey started. Seek strangers for quests and glory.");
  updateHUD();
}

ui.startBtn.onclick = beginGame;
ui.openShopBtn.onclick = openShop;
ui.closeShopBtn.onclick = () => ui.shopModal.classList.add("hidden");

window.addEventListener("keydown", (event) => {
  keys.add(event.key.toLowerCase());
  if (event.key === " ") {
    event.preventDefault();
    attemptAttack();
  }
  if (event.key.toLowerCase() === "e") interact();
  if (event.key === "Escape") {
    closeDialog();
    ui.shopModal.classList.add("hidden");
  }
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.key.toLowerCase());
});

buildCharacterCards();
requestAnimationFrame(loop);
