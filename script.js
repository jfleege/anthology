const hotspots = document.querySelectorAll('.hotspot');
const status = document.querySelector('#status');

hotspots.forEach(button => {
  button.addEventListener('click', () => {
    const media = button.dataset.media;

    // TODO: Update the status paragraph
    // to display "Opening music...", etc.
    status.textContent = `Opening ${media}...`;
  });
});