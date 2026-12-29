const hotspots = document.querySelectorAll('.hotspot');
const status = document.querySelector('#status');

hotspots.forEach(button => {
  button.addEventListener('click', () => {
    const media = button.dataset.media;

    status.textContent = `Opening ${media}...`;
  });
});

async function loadBooks() {
    const response = await fetch('content/books/index.json');
    const files = await response.json();
    const shelf = document.querySelector('#bookshelf');
  
    for (const file of files) {
      const bookResponse = await fetch(`content/books/${file}`);
      const book = await bookResponse.json();
  
      const spine = document.createElement('button');
      spine.classList.add('book-spine');
      spine.style.backgroundColor = book.color;
  
      // TODO 1: Make the spine display the book title.
      spine.textContent = book.title;
  
      spine.addEventListener('click', () => {
        // TODO 2: Make the status display the author
        // and rating of the book you clicked.
        status.textContent = `Author: ${book.author}, Rating: ${book.rating}`;
      });
  
      shelf.appendChild(spine);
    }
  }
  
  loadBooks();