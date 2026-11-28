(() => {
    const menu = document.querySelector('#menu');
    const toggle = document.querySelector('#bt-menu');
    const menuLinks = menu?.querySelector('ul');
    if (menu && toggle && menuLinks) {
        menuLinks.id = 'mf-catalog-menu';
        toggle.setAttribute('aria-controls', menuLinks.id);
        const setMenu = open => {
            toggle.setAttribute('aria-expanded', String(open));
            toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
            menu.classList.toggle('menu-out', open);
        };
        toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
        menu.addEventListener('keydown', event => {
            if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
                setMenu(false);
                toggle.focus();
            }
        });
    }

    document.querySelectorAll('.catalog-filter button').forEach(button => {
        button.addEventListener('click', () => {
            const filter = button.parentElement;
            filter.querySelectorAll('button').forEach(option =>
                option.setAttribute('aria-pressed', String(option === button)));
            const cards = document.getElementById(filter.dataset.target);
            cards.querySelectorAll('[data-groups]').forEach(card => {
                card.hidden = button.dataset.filter !== 'all' &&
                    !card.dataset.groups.split(' ').includes(button.dataset.filter);
            });
        });
    });

    document.querySelectorAll('[data-tour]').forEach(link => {
        link.addEventListener('click', event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            const card = link.closest('.catalog-tour');
            const existing = card.querySelector('iframe');
            if (existing) {
                existing.scrollIntoView({block:'nearest'});
                existing.focus({preventScroll:true});
                return;
            }
            const frame = document.createElement('iframe');
            frame.className = 'tour-frame';
            frame.title = link.dataset.tour;
            frame.src = link.href;
            frame.allow = 'fullscreen; xr-spatial-tracking';
            frame.referrerPolicy = 'strict-origin-when-cross-origin';
            card.append(frame);
            frame.scrollIntoView({block:'nearest'});
            frame.focus({preventScroll:true});
        });
    });

    const dialog = document.querySelector('.catalog-lightbox');
    if (!dialog || typeof dialog.showModal !== 'function') return;
    const image = dialog.querySelector('img');
    const count = dialog.querySelector('.lightbox-count');
    const previous = dialog.querySelector('[data-prev]');
    const next = dialog.querySelector('[data-next]');
    let group = [];
    let active = 0;
    let opener;
    const show = index => {
        active = (index + group.length) % group.length;
        const link = group[active];
        image.src = link.href;
        image.alt = link.querySelector('img').alt;
        count.textContent = (active + 1) + ' / ' + group.length;
    };
    const move = step => show(active + step);
    document.querySelectorAll('.catalog-gallery').forEach(gallery => {
        const entries = Array.from(gallery.querySelectorAll('a'));
        entries.forEach((link, index) => link.addEventListener('click', event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            group = entries;
            opener = link;
            previous.hidden = next.hidden = group.length < 2;
            show(index);
            dialog.showModal();
        }));
    });
    previous.addEventListener('click', () => move(-1));
    next.addEventListener('click', () => move(1));
    dialog.addEventListener('keydown', event => {
        if (event.key === 'ArrowLeft') move(-1);
        if (event.key === 'ArrowRight') move(1);
    });
    dialog.addEventListener('close', () => opener?.focus());
})();
