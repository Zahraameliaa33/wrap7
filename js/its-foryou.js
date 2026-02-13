const loveBtn = document.querySelector(".btn.solid");
const stream = document.querySelector(".reaction-stream");

loveBtn.addEventListener("click", () => {
  createStreamHearts();
});

function createStreamHearts() {
  for (let i = 0; i < 8; i++) {
    setTimeout(() => {
      const heart = document.createElement("span");
      heart.classList.add("stream-heart");

      // Random heart color
      const hearts = ["❤️", "💗", "💜", "💙"];
      heart.innerHTML = hearts[Math.floor(Math.random() * hearts.length)];

      // Slight horizontal randomness
      heart.style.left = Math.random() * 20 + "px";

      stream.appendChild(heart);

      setTimeout(() => {
        heart.remove();
      }, 2500);
    }, i * 150); // stagger effect
  }
}


// set --vh to 1% of the viewport height to avoid mobile vh bugs
  function setVh() {
    document.documentElement.style.setProperty('--vh', `${window.innerHeight * 0.01}px`);
  }
  setVh();
  window.addEventListener('resize', setVh);
