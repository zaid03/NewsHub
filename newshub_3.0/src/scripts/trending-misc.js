
let trending = [];
let currentPage = 0;
const itemsPerPage = 4;

document.addEventListener('DOMContentLoaded', () => {
    fetchTrendingTopics();

    setInterval(() => {
        if (trending.length === 0) return;

        const totalPages = Math.ceil(trending.length / itemsPerPage);
        currentPage = (currentPage + 1) % totalPages;
        renderTrendingTopics();
    }, 5000);

    setInterval(fetchTrendingTopics, 30000);
});

function renderTrendingTopics() {
    const trendingContainer = document.querySelector('.trending-topics');
    if (!trendingContainer) return;

    trendingContainer.querySelectorAll('li').forEach(item => item.remove());

    const startIndex = currentPage * itemsPerPage;
    const currentItems = trending.slice(startIndex, startIndex + itemsPerPage);

    currentItems.forEach(topic => {
        const listItem = document.createElement('li');
        listItem.innerHTML = `<a href="${topic.link}" class="article-link">${topic.title}</a>`;
        trendingContainer.appendChild(listItem);
    });
}

function renderNoTopics() {
    const trendingContainer = document.querySelector('.trending-topics');
    if (!trendingContainer) return;

    trendingContainer.querySelectorAll('li').forEach(item => item.remove());
    const listItem = document.createElement('li');
    listItem.classList.add('no-trending');
    listItem.textContent = 'Nothing is trending for now';
    trendingContainer.appendChild(listItem);
}

function fetchTrendingTopics() {
    fetch("http://localhost:3000/api/trending/bring")
    .then(res => res.json())
    .then(result => {
        if (result.success) {
            trending = result.trending || [];
            currentPage = 0;

            if (trending.length === 0) {
                renderNoTopics();
            } else {
                renderTrendingTopics();
            }
        }
    })
    .catch(error => console.error("Trending refresh error:", error));
}