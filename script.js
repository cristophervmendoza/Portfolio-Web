
(function() {
    'use strict';
    
    const protections = {
        contextMenu: e => e.preventDefault(),
        copy: e => e.preventDefault(),
        cut: e => e.preventDefault(),
        paste: e => e.preventDefault(),
        selectStart: e => {
            if (!['INPUT', 'TEXTAREA'].includes(e.target.tagName)) e.preventDefault();
        },
        dragStart: e => {
            if (e.target.tagName === 'IMG') e.preventDefault();
        }
    };
    
    Object.entries(protections).forEach(([event, handler]) => {
        document.addEventListener(event.toLowerCase(), handler);
    });
    
    document.addEventListener('keydown', e => {
        const blockedKeys = [
            e.key === 'F12',
            e.ctrlKey && e.shiftKey && ['I', 'C', 'J'].includes(e.key),
            e.ctrlKey && ['u', 's', 'c', 'a'].includes(e.key)
        ];
        
        if (blockedKeys.some(blocked => blocked)) {
            e.preventDefault();
            return false;
        }
    });
    
    const threshold = 160;
    setInterval(() => {
        if (window.outerWidth - window.innerWidth > threshold ||
            window.outerHeight - window.innerHeight > threshold) {
            document.body.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100vh;font-family:sans-serif;"><h1>⚠️ Acceso no autorizado</h1></div>';
        }
    }, 500);
    
    console.log('%c⚠️ ADVERTENCIA', 'color: red; font-size: 40px; font-weight: bold;');
    console.log('%cPortfolio protegido. Uso no autorizado prohibido.', 'color: orange; font-size: 16px;');
})();

const CONFIG = {
    githubUsername: 'cristophervmendoza',
    reposPerPage: 9,
    animationDelay: 50,
    scrollOffset: 80
};

let currentLang = 'es';
let allRepos = [];
let currentPage = 0;

const DOM = {
    langToggle: document.getElementById('langToggle'),
    currentLangSpan: document.getElementById('currentLang'),
    themeBtn: document.getElementById('themeBtn'),
    themeDropdown: document.getElementById('themeDropdown'),
    body: document.body,
    contactModal: document.getElementById('contactModal'),
    openContactBtn: document.getElementById('openContactModal'),
    closeModalBtn: document.getElementById('modalClose'),
    modalOverlay: document.getElementById('modalOverlay'),
    projectsContainer: document.querySelector('.projects-grid'),
    prevBtn: document.getElementById('prevProjects'),
    nextBtn: document.getElementById('nextProjects'),
    dotsContainer: document.getElementById('projectsDots')
};

function updateLanguage() {
    document.querySelectorAll('[data-es][data-en]').forEach(element => {
        const text = currentLang === 'es' ? element.getAttribute('data-es') : element.getAttribute('data-en');
        element.textContent = text;
    });
}

DOM.langToggle?.addEventListener('click', () => {
    currentLang = currentLang === 'es' ? 'en' : 'es';
    DOM.currentLangSpan.textContent = currentLang.toUpperCase();
    updateLanguage();
    if (allRepos.length > 0) displayProjects();
});


const savedTheme = localStorage.getItem('theme') || 'default';
DOM.body.setAttribute('data-theme', savedTheme);

DOM.themeBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    DOM.themeDropdown.classList.toggle('active');
});

document.querySelectorAll('.theme-dropdown button').forEach(button => {
    button.addEventListener('click', () => {
        const theme = button.getAttribute('data-theme');
        DOM.body.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
        DOM.themeDropdown.classList.remove('active');
    });
});

document.addEventListener('click', () => {
    DOM.themeDropdown?.classList.remove('active');
});


document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const targetSection = document.querySelector(link.getAttribute('href'));
        
        if (targetSection) {
            window.scrollTo({
                top: targetSection.offsetTop - CONFIG.scrollOffset,
                behavior: 'smooth'
            });
        }
    });
});

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
        }
    });
}, {
    threshold: 0.1,
    rootMargin: '0px 0px -100px 0px'
});

document.querySelectorAll('.experience-card, .skill-category').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    observer.observe(el);
});

window.addEventListener('scroll', () => {
    let current = '';
    document.querySelectorAll('.section').forEach(section => {
        if (window.pageYOffset >= section.offsetTop - 100) {
            current = section.getAttribute('id');
        }
    });

    document.querySelectorAll('.nav-link').forEach(link => {
        link.style.color = link.getAttribute('href') === `#${current}` 
            ? 'var(--accent-red)' 
            : 'var(--text-primary)';
    });
});


function openModal() {
    DOM.contactModal?.classList.add('active');
    DOM.body.style.overflow = 'hidden';
}

function closeModal() {
    DOM.contactModal?.classList.remove('active');
    DOM.body.style.overflow = '';
}

DOM.openContactBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    openModal();
});

DOM.closeModalBtn?.addEventListener('click', closeModal);
DOM.modalOverlay?.addEventListener('click', closeModal);

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && DOM.contactModal?.classList.contains('active')) {
        closeModal();
    }
});


async function fetchGitHubRepos() {
    try {
        const response = await fetch(
            `https://api.github.com/users/${CONFIG.githubUsername}/repos?sort=updated&per_page=100`
        );
        const repos = await response.json();
        
        allRepos = repos.filter(repo => !repo.fork && !repo.private);
        
        if (allRepos.length > 0) {
            displayProjects();
            createDots();
            updateButtons();
        }
    } catch (error) {
        console.error('Error al cargar repositorios:', error);
        showFallbackProjects();
    }
}

function displayProjects() {
    if (!DOM.projectsContainer) return;
    
    DOM.projectsContainer.innerHTML = '';
    
    const start = currentPage * CONFIG.reposPerPage;
    const end = start + CONFIG.reposPerPage;
    const reposToShow = allRepos.slice(start, end);
    
    reposToShow.forEach((repo, index) => {
        const projectCard = createProjectCard(repo, start + index + 1);
        DOM.projectsContainer.appendChild(projectCard);
        
        setTimeout(() => {
            projectCard.style.opacity = '1';
            projectCard.style.transform = 'translateY(0)';
        }, index * CONFIG.animationDelay);
    });
}

function createProjectCard(repo, globalIndex) {
    const projectCard = document.createElement('a');
    projectCard.href = repo.html_url;
    projectCard.target = '_blank';
    projectCard.className = 'project-card';
    
    const formattedName = repo.name
        .replace(/[-_]/g, ' ')
        .split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');
    
    const description = repo.description || 
        (currentLang === 'es' ? 'Proyecto de desarrollo' : 'Development project');
    
    const truncatedDesc = description.length > 80 
        ? description.substring(0, 80) + '...' 
        : description;
    
    const languageTag = repo.language ? `<span>${repo.language}</span>` : '';
    const topicTags = repo.topics
        .slice(0, 2)
        .map(topic => `<span>${topic}</span>`)
        .join('');
    
    projectCard.innerHTML = `
        <div class="project-thumbnail">
            <img src="https://opengraph.githubassets.com/1/${CONFIG.githubUsername}/${repo.name}" 
                 alt="${formattedName}"
                 onerror="this.src='https://via.placeholder.com/400x200/0a0a0a/ef4444?text=${encodeURIComponent(repo.name)}'">
        </div>
        <div class="project-content">
            <div class="project-number">${String(globalIndex).padStart(2, '0')}</div>
            <h3>${formattedName}</h3>
            <p>${truncatedDesc}</p>
            <div class="project-tags">
                ${languageTag}
                ${topicTags}
            </div>
        </div>
        <div class="project-link-icon">→</div>
    `;
    
    projectCard.style.opacity = '0';
    projectCard.style.transform = 'translateY(20px)';
    projectCard.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
    
    return projectCard;
}

function createDots() {
    if (!DOM.dotsContainer) return;
    
    const totalPages = Math.ceil(allRepos.length / CONFIG.reposPerPage);
    DOM.dotsContainer.innerHTML = '';
    
    for (let i = 0; i < totalPages; i++) {
        const dot = document.createElement('button');
        dot.className = 'carousel-dot';
        if (i === currentPage) dot.classList.add('active');
        
        dot.addEventListener('click', () => {
            currentPage = i;
            displayProjects();
            updateButtons();
            updateDots();
        });
        
        DOM.dotsContainer.appendChild(dot);
    }
}

function updateDots() {
    document.querySelectorAll('.carousel-dot').forEach((dot, index) => {
        dot.classList.toggle('active', index === currentPage);
    });
}

function updateButtons() {
    const totalPages = Math.ceil(allRepos.length / CONFIG.reposPerPage);
    if (DOM.prevBtn) DOM.prevBtn.disabled = currentPage === 0;
    if (DOM.nextBtn) DOM.nextBtn.disabled = currentPage >= totalPages - 1;
}

function navigateCarousel(direction) {
    const totalPages = Math.ceil(allRepos.length / CONFIG.reposPerPage);
    
    if (direction === 'prev' && currentPage > 0) {
        currentPage--;
    } else if (direction === 'next' && currentPage < totalPages - 1) {
        currentPage++;
    } else {
        return;
    }
    
    displayProjects();
    updateButtons();
    updateDots();
}

DOM.prevBtn?.addEventListener('click', () => navigateCarousel('prev'));
DOM.nextBtn?.addEventListener('click', () => navigateCarousel('next'));

function showFallbackProjects() {
    console.log('Mostrando proyectos de respaldo...');
}


document.addEventListener('DOMContentLoaded', () => {
    fetchGitHubRepos();
    
    document.querySelectorAll('img').forEach(img => {
        img.setAttribute('draggable', 'false');
        img.addEventListener('contextmenu', e => e.preventDefault());
    });
});
