// ==================== CONFIGURATION ==================== //
const CONFIG = {
    particleCount: window.innerWidth > 768 ? 80 : 40,
    maxSpeed: 0.4,
    connectionDistance: 150,
    particleSize: { min: 1, max: 2.5 }
};

// ==================== VARIABLES GLOBALES ==================== //
let canvas, ctx, particles = [];
let mouseX = 0, mouseY = 0;
let animationFrame;

// ==================== INITIALISATION ==================== //
document.addEventListener('DOMContentLoaded', () => {
    initCanvas();
    initNavbar();
    initScrollAnimations();
    initSmoothScroll();
    initMobileMenu();
    initGradientAnimation();
    initLazyLoad();
    initHoverEffects();
    initImageZoom();
});

// ==================== ZOOM IMAGES (lightbox global) ==================== //
function initImageZoom() {
    const selector = 'a[href$=".png"], a[href$=".jpg"], a[href$=".jpeg"], a[href$=".webp"], a[href$=".gif"]';
    let overlay = null;
    function closeZoom() {
        if (!overlay) return;
        const ref = overlay; overlay = null;
        ref.classList.remove('show');
        setTimeout(() => ref.remove(), 260);
        document.body.style.overflow = '';
    }
    document.querySelectorAll(selector).forEach((a) => {
        a.style.cursor = 'zoom-in';
        a.addEventListener('click', (e) => {
            e.preventDefault();
            if (overlay) return;
            overlay = document.createElement('div');
            overlay.className = 'img-zoom-overlay';
            const img = document.createElement('img');
            img.src = a.getAttribute('href');
            const inner = a.querySelector('img');
            img.alt = inner ? inner.alt : '';
            overlay.appendChild(img);
            document.body.appendChild(overlay);
            document.body.style.overflow = 'hidden';
            requestAnimationFrame(() => overlay.classList.add('show'));
            overlay.addEventListener('click', closeZoom);
        });
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeZoom(); });
}

// ==================== CANVAS PARTICLES ==================== //
function initCanvas() {
    canvas = document.getElementById('bg-canvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    resizeCanvas();
    createParticles();
    animateCanvas();
    window.addEventListener('resize', debounce(resizeCanvas, 250));
    window.addEventListener('mousemove', throttle(updateMousePosition, 50));
}

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    if (particles.length === 0) createParticles();
}

function createParticles() {
    particles = [];
    for (let i = 0; i < CONFIG.particleCount; i++) {
        particles.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            vx: (Math.random() - 0.5) * CONFIG.maxSpeed,
            vy: (Math.random() - 0.5) * CONFIG.maxSpeed,
            size: Math.random() * (CONFIG.particleSize.max - CONFIG.particleSize.min) + CONFIG.particleSize.min,
            opacity: Math.random() * 0.5 + 0.3
        });
    }
}

function updateMousePosition(e) {
    mouseX = e.clientX;
    mouseY = e.clientY;
}

function animateCanvas() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach((p, i) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
        const dx = mouseX - p.x;
        const dy = mouseY - p.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < 150) {
            const force = (150 - distance) / 150;
            p.x -= dx * force * 0.01;
            p.y -= dy * force * 0.01;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0, 212, 255, ${p.opacity})`;
        ctx.fill();
        particles.slice(i + 1).forEach(p2 => {
            const dx = p.x - p2.x;
            const dy = p.y - p2.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < CONFIG.connectionDistance) {
                ctx.beginPath();
                ctx.moveTo(p.x, p.y);
                ctx.lineTo(p2.x, p2.y);
                const opacity = (1 - dist / CONFIG.connectionDistance) * 0.15;
                ctx.strokeStyle = `rgba(0, 212, 255, ${opacity})`;
                ctx.lineWidth = 0.5;
                ctx.stroke();
            }
        });
    });
    animationFrame = requestAnimationFrame(animateCanvas);
}

// ==================== NAVBAR ==================== //
function initNavbar() {
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;

    window.addEventListener('scroll', throttle(() => {
        navbar.classList.toggle('scrolled', window.pageYOffset > 50);
        updateActiveNavLink();
    }, 80));

    // Init au chargement
    updateActiveNavLink();
}

function updateActiveNavLink() {
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.navbar .menu li a');

    if (sections.length > 0) {
        // Page index.html : détection par scroll
        const navHeight = document.querySelector('.navbar')?.offsetHeight || 80;
        const scrollPos = window.pageYOffset + navHeight + 10;

        let currentSection = sections[0].getAttribute('id');
        sections.forEach(section => {
            if (scrollPos >= section.offsetTop) {
                currentSection = section.getAttribute('id');
            }
        });

        navLinks.forEach(link => {
            link.classList.remove('active');
            const href = link.getAttribute('href') || '';
            if (href === `#${currentSection}` || href === `index.html#${currentSection}`) {
                link.classList.add('active');
            }
        });
    } else {
        // Autres pages : activer selon nom de fichier courant
        const currentPage = window.location.pathname.split('/').pop() || 'index.html';
        navLinks.forEach(link => {
            link.classList.remove('active');
            const href = (link.getAttribute('href') || '').split('#')[0];
            if (href === currentPage) {
                link.classList.add('active');
            }
        });
    }
}

// ==================== MENU BURGER (Fix Safari + Chrome mobile) ==================== //
function initMobileMenu() {
    const menuToggle = document.querySelector('.menu-toggle');
    const menu = document.querySelector('.navbar .menu');
    if (!menuToggle || !menu) return;

    let isOpen = false;
    let lastTouchEnd = 0; // Fix Chrome : évite le double déclenchement touch + click

    function openMenu() {
        isOpen = true;
        menuToggle.classList.add('active');
        menu.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeMenu() {
        isOpen = false;
        menuToggle.classList.remove('active');
        menu.classList.remove('active');
        document.body.style.overflow = '';
    }

    // ---- BOUTON BURGER ----

    // Touch (Safari + Chrome mobile)
    menuToggle.addEventListener('touchend', (e) => {
        e.preventDefault();
        e.stopPropagation();
        lastTouchEnd = Date.now(); // On note l'heure du touch
        isOpen ? closeMenu() : openMenu();
    }, { passive: false });

    // Click (desktop + Chrome mobile qui déclenche click après touch)
    menuToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        // Si un touch vient de se produire il y a moins de 300ms, on ignore le click
        // pour éviter le double déclenchement sur Chrome mobile
        if (Date.now() - lastTouchEnd < 300) return;
        isOpen ? closeMenu() : openMenu();
    });

    // ---- LIENS DU MENU ----
    menu.querySelectorAll('a').forEach(link => {
        link.addEventListener('touchend', (e) => {
            e.stopPropagation();
            lastTouchEnd = Date.now();
            closeMenu();
        }, { passive: true });

        link.addEventListener('click', () => {
            if (Date.now() - lastTouchEnd < 300) return;
            closeMenu();
        });
    });

    // ---- FERMER EN DEHORS ----
    document.addEventListener('touchend', (e) => {
        if (isOpen && !menu.contains(e.target) && !menuToggle.contains(e.target)) {
            closeMenu();
        }
    }, { passive: true });

    document.addEventListener('click', (e) => {
        if (Date.now() - lastTouchEnd < 300) return;
        if (isOpen && !menu.contains(e.target) && !menuToggle.contains(e.target)) {
            closeMenu();
        }
    });
}

// ==================== SMOOTH SCROLL ==================== //
function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            const href = this.getAttribute('href');
            if (href === '#') return;
            e.preventDefault();
            const target = document.querySelector(href);
            if (!target) return;
            window.scrollTo({ top: target.offsetTop - 80, behavior: 'smooth' });
        });
    });
}

// ==================== ANIMATIONS AU SCROLL ==================== //
function initScrollAnimations() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.opacity = '1';
                entry.target.style.transform = 'translateY(0)';
            }
        });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

    const elements = document.querySelectorAll(`
        .glass-card, .comp-card, .project-card,
        .expertise-card, .stat-card, .realisation,
        .section-title, .about-text, .contact-method
    `);

    elements.forEach((el, index) => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(40px)';
        el.style.transition = `opacity 0.6s ease ${index * 0.08}s, transform 0.6s ease ${index * 0.08}s`;
        observer.observe(el);
    });
}

// ==================== GRADIENT ANIMÉ ==================== //
function initGradientAnimation() {
    const style = document.createElement('style');
    style.textContent = `
        @keyframes gradientShift {
            0% { background-position: 0% 50%; }
            50% { background-position: 100% 50%; }
            100% { background-position: 0% 50%; }
        }
        .gradient-text {
            background-size: 200% 200%;
            animation: gradientShift 4s ease infinite;
        }
    `;
    document.head.appendChild(style);
}

// ==================== LAZY LOAD IMAGES ==================== //
function initLazyLoad() {
    const images = document.querySelectorAll('img[data-src]');
    const imageObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const img = entry.target;
                img.src = img.dataset.src;
                img.removeAttribute('data-src');
                imageObserver.unobserve(img);
            }
        });
    });
    images.forEach(img => imageObserver.observe(img));
}

// ==================== HOVER EFFECTS ==================== //
function initHoverEffects() {
    document.querySelectorAll('.glass-card, .comp-card, .project-card').forEach(card => {
        card.addEventListener('mouseenter', function() {
            this.style.boxShadow = '0 20px 60px rgba(0, 212, 255, 0.3)';
        });
        card.addEventListener('mouseleave', function() {
            this.style.boxShadow = '0 8px 32px rgba(0, 0, 0, 0.3)';
        });
    });

    document.querySelectorAll('.card-icon, .expertise-icon, .project-icon').forEach(icon => {
        icon.addEventListener('mouseenter', function() {
            this.style.transform = 'scale(1.1) rotate(5deg)';
            this.style.transition = 'transform 0.3s ease';
        });
        icon.addEventListener('mouseleave', function() {
            this.style.transform = 'scale(1) rotate(0deg)';
        });
    });
}

// ==================== COMPTEURS ANIMÉS ==================== //
function animateCounter(element, target, duration = 2000) {
    let start = 0;
    const increment = target / (duration / 16);
    function update() {
        start += increment;
        if (start < target) {
            element.textContent = Math.floor(start) + '+';
            requestAnimationFrame(update);
        } else {
            element.textContent = target + '+';
        }
    }
    update();
}

const statsObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            const target = parseInt(entry.target.textContent);
            if (!isNaN(target)) animateCounter(entry.target, target);
            statsObserver.unobserve(entry.target);
        }
    });
}, { threshold: 0.5 });

document.querySelectorAll('.stat-number').forEach(stat => statsObserver.observe(stat));

// ==================== SCROLL TO TOP ==================== //
const scrollTopBtn = document.querySelector('.scroll-top');
if (scrollTopBtn) {
    scrollTopBtn.addEventListener('click', (e) => {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
}

// ==================== UTILITAIRES ==================== //
function debounce(func, wait) {
    let timeout;
    return function(...args) {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), wait);
    };
}

function throttle(func, limit) {
    let inThrottle;
    return function(...args) {
        if (!inThrottle) {
            func.apply(this, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

// ==================== NETTOYAGE ==================== //
window.addEventListener('beforeunload', () => {
    if (animationFrame) cancelAnimationFrame(animationFrame);
});

// ==================== TRANSITIONS DE PAGE FLUIDES ==================== //
function initPageTransitions() {
    // Corriger l'opacité quand on revient en arrière (SANS transform pour ne pas casser la navbar fixed)
    window.addEventListener('pageshow', function() {
        document.body.style.opacity = '1';
        document.body.classList.remove('page-transition-out');
    });

    document.querySelectorAll('a').forEach(link => {
        const href = link.getAttribute('href');
        if (
            !href ||
            href.startsWith('#') ||
            href.startsWith('mailto') ||
            href.startsWith('http') ||
            link.hasAttribute('download') ||
            link.target === '_blank'
        ) return;

        link.addEventListener('click', function(e) {
            e.preventDefault();
            const target = this.getAttribute('href');
            document.body.classList.add('page-transition-out');
            setTimeout(() => {
                window.location.href = target;
            }, 280);
        });
    });
}

document.addEventListener('DOMContentLoaded', () => {
    initPageTransitions();
});

// ==================== SIDE NAV FLOTTANTE ==================== //
function initSideNav() {
    const sideNav = document.getElementById('side-nav');
    if (!sideNav) return;

    const items = sideNav.querySelectorAll('.side-nav-item');
    const sections = ['accueil', 'about', 'projets-recents', 'contact'];

    function updateSideNav() {
        const navHeight = document.querySelector('.navbar')?.offsetHeight || 80;
        const scrollPos = window.pageYOffset + navHeight + 50;
        let current = sections[0];

        sections.forEach(id => {
            const el = document.getElementById(id);
            if (el && scrollPos >= el.offsetTop) {
                current = id;
            }
        });

        items.forEach(item => {
            item.classList.remove('active');
            if (item.getAttribute('href') === `#${current}`) {
                item.classList.add('active');
            }
        });
    }

    window.addEventListener('scroll', throttle(updateSideNav, 80));
    updateSideNav();
}

document.addEventListener('DOMContentLoaded', () => {
    initSideNav();
});
// ==================== APERÇU PDF (MODALE) ==================== //
function initPdfPreview() {
    // Créer la modale une seule fois
    const overlay = document.createElement('div');
    overlay.className = 'pdf-modal-overlay';
    overlay.innerHTML = `
        <div class="pdf-modal" role="dialog" aria-modal="true">
            <div class="pdf-modal-header">
                <div class="pdf-modal-title"><i class="fas fa-file-pdf"></i><span class="pdf-modal-name">Document</span></div>
                <div class="pdf-modal-actions">
                    <a class="pdf-modal-dl" href="#" download><i class="fas fa-download"></i><span>Télécharger</span></a>
                    <button class="pdf-modal-close" aria-label="Fermer">&times;</button>
                </div>
            </div>
            <div class="pdf-modal-body"><iframe title="Aperçu PDF"></iframe></div>
        </div>`;
    document.body.appendChild(overlay);

    const iframe = overlay.querySelector('iframe');
    const dl = overlay.querySelector('.pdf-modal-dl');
    const nameEl = overlay.querySelector('.pdf-modal-name');
    const closeBtn = overlay.querySelector('.pdf-modal-close');

    function openModal(pdf, title) {
        iframe.src = pdf;
        dl.href = pdf;
        nameEl.textContent = title || pdf;
        overlay.classList.add('open');
        document.body.style.overflow = 'hidden';
    }

    function closeModal() {
        overlay.classList.remove('open');
        iframe.src = '';
        document.body.style.overflow = '';
    }

    // Ouvrir depuis tout élément .js-pdf-preview
    document.querySelectorAll('.js-pdf-preview').forEach(el => {
        el.addEventListener('click', (e) => {
            e.preventDefault();
            openModal(el.getAttribute('data-pdf'), el.getAttribute('data-title'));
        });
    });

    // Fermeture
    closeBtn.addEventListener('click', closeModal);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && overlay.classList.contains('open')) closeModal(); });
}

document.addEventListener('DOMContentLoaded', initPdfPreview);
