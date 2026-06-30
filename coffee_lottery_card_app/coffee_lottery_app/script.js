const board = document.querySelector('#board');
const buyerCountInput = document.querySelector('#buyerCount');
const startBtn = document.querySelector('#startBtn');
const resetBtn = document.querySelector('#resetBtn');
const statusTitle = document.querySelector('#statusTitle');
const statusText = document.querySelector('#statusText');
const foundCountEl = document.querySelector('#foundCount');
const targetCountEl = document.querySelector('#targetCount');
const toast = document.querySelector('#toast');
const modal = document.querySelector('#resultModal');
const modalTitle = document.querySelector('#modalTitle');
const modalText = document.querySelector('#modalText');
const closeModalBtn = document.querySelector('#closeModalBtn');
const canvas = document.querySelector('#confettiCanvas');
const ctx = canvas.getContext('2d');

const TOTAL_CARDS = 25;
const safeEmojis = ['🥐', '🍩', '🍪', '🍰', '🧁', '🥨', '🍫', '🍮', '🥞', '🍯', '🥤', '🫖', '🍵', '🥛', '🍦'];
const buyerEmojis = ['☕', '💸', '🧾', '🫡', '😵', '🔥'];
let cards = [];
let targetBuyers = 1;
let foundBuyers = 0;
let gameStarted = false;
let gameDone = false;
let confettiParticles = [];
let confettiAnimation = null;

function clampBuyerCount(value) {
  const number = Number.parseInt(value, 10);
  if (Number.isNaN(number)) return 1;
  return Math.min(Math.max(number, 1), TOTAL_CARDS);
}

function shuffle(array) {
  const copied = [...array];
  for (let i = copied.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copied[i], copied[j]] = [copied[j], copied[i]];
  }
  return copied;
}

function makeCards() {
  board.innerHTML = '';
  cards = Array.from({ length: TOTAL_CARDS }, (_, index) => ({
    id: index,
    isBuyer: false,
    flipped: false,
    emoji: '☕'
  }));

  cards.forEach((card, index) => {
    const button = document.createElement('button');
    button.className = 'card';
    button.type = 'button';
    button.setAttribute('aria-label', `${index + 1}번 카드`);
    button.style.animationDelay = `${index * 22}ms`;
    button.innerHTML = `
      <span class="card-inner">
        <span class="face front">
          <span class="front-content">
            <span class="card-mark">☕</span>
            <span class="card-label">PICK ME</span>
          </span>
        </span>
        <span class="face back safe">
          <span class="back-content">
            <span class="card-mark">😋</span>
            <span class="card-label">커피 얻어먹기</span>
          </span>
        </span>
      </span>
    `;
    button.addEventListener('click', () => flipCard(index, button));
    board.appendChild(button);
  });
}

function assignResults() {
  const buyerIndexes = new Set(shuffle([...Array(TOTAL_CARDS).keys()]).slice(0, targetBuyers));
  cards = cards.map((card, index) => {
    const isBuyer = buyerIndexes.has(index);
    return {
      ...card,
      isBuyer,
      flipped: false,
      emoji: isBuyer
        ? buyerEmojis[index % buyerEmojis.length]
        : safeEmojis[index % safeEmojis.length]
    };
  });

  [...board.children].forEach((button, index) => {
    const back = button.querySelector('.back');
    const mark = button.querySelector('.back .card-mark');
    const label = button.querySelector('.back .card-label');
    const card = cards[index];

    button.classList.remove('flipped', 'hit');
    back.classList.toggle('buyer', card.isBuyer);
    back.classList.toggle('safe', !card.isBuyer);
    mark.textContent = card.emoji;
    label.textContent = card.isBuyer ? '커피 사기' : '커피 얻어먹기';
  });
}

function startGame() {
  targetBuyers = clampBuyerCount(buyerCountInput.value);
  buyerCountInput.value = targetBuyers;
  foundBuyers = 0;
  gameStarted = false;
  gameDone = false;
  foundCountEl.textContent = '0';
  targetCountEl.textContent = String(targetBuyers);
  hideModal();
  stopConfetti();

  makeCards();
  statusTitle.textContent = '카드 섞는 중...';
  statusText.textContent = '잠깐만요. 커피 사기 카드가 랜덤으로 배치되고 있습니다.';

  const cardButtons = [...board.children];
  cardButtons.forEach((button, index) => {
    setTimeout(() => button.classList.add('shuffling'), index * 18);
  });

  setTimeout(() => {
    assignResults();
    cardButtons.forEach(button => button.classList.remove('shuffling'));
    gameStarted = true;
    statusTitle.textContent = '카드 선택 시작';
    statusText.textContent = `${targetBuyers}명이 나올 때까지 카드를 하나씩 뒤집으세요.`;
    showToast('카드가 모두 섞였습니다. 이제 뒤집어보세요!');
  }, 1200);
}

function flipCard(index, button) {
  if (!gameStarted) {
    showToast('먼저 카드 섞기를 눌러주세요.');
    return;
  }
  if (gameDone || cards[index].flipped) return;

  const card = cards[index];
  card.flipped = true;
  button.classList.add('flipped');

  if (card.isBuyer) {
    foundBuyers += 1;
    foundCountEl.textContent = String(foundBuyers);
    button.classList.add('hit');
    burstConfetti(130);

    if (foundBuyers >= targetBuyers) {
      gameDone = true;
      statusTitle.textContent = '당첨입니다~~';
      statusText.textContent = `커피 사기 ${targetBuyers}명 모두 찾았습니다. 오늘 커피 잘 마시겠습니다.`;
      setTimeout(() => showResultModal(), 500);
    } else {
      statusTitle.textContent = `커피 사기 ${foundBuyers}명 발견`;
      statusText.textContent = `아직 ${targetBuyers - foundBuyers}명 남았습니다. 계속 뒤집으세요.`;
      showToast(`커피 사기 발견! 아직 ${targetBuyers - foundBuyers}명 남음`);
    }
  } else {
    statusTitle.textContent = '커피 얻어먹기 성공';
    statusText.textContent = `현재 커피 사기 ${foundBuyers}/${targetBuyers}명 발견. 계속 진행하세요.`;
  }
}

function resetGame() {
  foundBuyers = 0;
  gameStarted = false;
  gameDone = false;
  foundCountEl.textContent = '0';
  targetBuyers = clampBuyerCount(buyerCountInput.value);
  targetCountEl.textContent = String(targetBuyers);
  statusTitle.textContent = '게임 준비 완료';
  statusText.textContent = '커피 살 사람 수를 입력하고 카드 섞기를 누르세요.';
  hideModal();
  stopConfetti();
  makeCards();
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove('show'), 1900);
}

function showResultModal() {
  modalTitle.textContent = '당첨입니다~~';
  modalText.textContent = targetBuyers === 1
    ? '한 명 뽑혔습니다. 오늘 커피 잘 마시겠습니다 ☕'
    : `${targetBuyers}명 전원 당첨 완료. 오늘 커피는 든든합니다 ☕`;
  modal.classList.remove('hidden');
  modal.setAttribute('aria-hidden', 'false');
  burstConfetti(280);
}

function hideModal() {
  modal.classList.add('hidden');
  modal.setAttribute('aria-hidden', 'true');
}

function resizeCanvas() {
  canvas.width = window.innerWidth * window.devicePixelRatio;
  canvas.height = window.innerHeight * window.devicePixelRatio;
  ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
}

function burstConfetti(count = 160) {
  resizeCanvas();
  const originX = window.innerWidth / 2;
  const originY = window.innerHeight * 0.32;
  const colors = ['#ffcc66', '#ff5c5c', '#38d996', '#fff3df', '#8bd3ff', '#d28cff'];

  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 4 + Math.random() * 9;
    confettiParticles.push({
      x: originX + (Math.random() - 0.5) * 90,
      y: originY + (Math.random() - 0.5) * 40,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 5,
      gravity: 0.18 + Math.random() * 0.12,
      rotation: Math.random() * Math.PI,
      rotationSpeed: (Math.random() - 0.5) * 0.34,
      size: 6 + Math.random() * 10,
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 120 + Math.random() * 60
    });
  }

  if (!confettiAnimation) animateConfetti();
}

function animateConfetti() {
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

  confettiParticles = confettiParticles.filter(particle => particle.life > 0);
  confettiParticles.forEach(particle => {
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.vy += particle.gravity;
    particle.rotation += particle.rotationSpeed;
    particle.life -= 1;

    ctx.save();
    ctx.translate(particle.x, particle.y);
    ctx.rotate(particle.rotation);
    ctx.globalAlpha = Math.max(particle.life / 120, 0);
    ctx.fillStyle = particle.color;
    ctx.fillRect(-particle.size / 2, -particle.size / 2, particle.size, particle.size * 0.56);
    ctx.restore();
  });

  if (confettiParticles.length > 0) {
    confettiAnimation = requestAnimationFrame(animateConfetti);
  } else {
    stopConfetti();
  }
}

function stopConfetti() {
  if (confettiAnimation) cancelAnimationFrame(confettiAnimation);
  confettiAnimation = null;
  confettiParticles = [];
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
}

buyerCountInput.addEventListener('input', () => {
  const count = clampBuyerCount(buyerCountInput.value);
  targetCountEl.textContent = String(count);
});

startBtn.addEventListener('click', startGame);
resetBtn.addEventListener('click', resetGame);
closeModalBtn.addEventListener('click', startGame);
window.addEventListener('resize', resizeCanvas);

makeCards();
resizeCanvas();
