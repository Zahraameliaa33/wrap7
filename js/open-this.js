function openModal() {
  document.getElementById("memeModal").classList.add("show");
}

function closeModal() {
  document.getElementById("memeModal").classList.remove("show");
}

function flipCard() {
  const cardInner = document.getElementById("flipInner");
  cardInner.classList.toggle("is-flipped");
}

// Optional: Reset the flip when closing the modal so it starts at the front next time
function closeModal() {
  const modal = document.getElementById("memeModal");
  const cardInner = document.getElementById("flipInner");
  
  modal.classList.remove("show");
  
  // Wait for modal animation to finish, then reset flip state
  setTimeout(() => {
    cardInner.classList.remove("is-flipped");
  }, 350);
}
