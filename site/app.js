(() => {
	'use strict';

	const API_URL = 'https://projets.nsi.xyz/api/public/projects?target=jeux';
	const TYPE_LABELS = {
		jeu: 'Jeu',
		site: 'Site web',
		video: 'Vidéo',
		image: 'Image',
		autre: 'Projet',
	};

	const state = {
		projects: [],
		year: 'all',
		classCode: 'all',
		query: '',
		loaded: false,
	};

	const grid = document.querySelector('#grid');
	const status = document.querySelector('#status');
	const count = document.querySelector('#project-count');
	const subtitle = document.querySelector('#gallery-sub');
	const search = document.querySelector('#search');
	const yearFilter = document.querySelector('#year-filter');
	const classFilter = document.querySelector('#class-filter');

	if (!grid || !status || !count || !subtitle || !search || !yearFilter || !classFilter) {
		return;
	}

	function safeUrl(value) {
		if (typeof value !== 'string' || !value) return null;
		try {
			const url = new URL(value);
			return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null;
		} catch {
			return null;
		}
	}

	function text(value, fallback = '') {
		return typeof value === 'string' && value.trim() ? value.trim() : fallback;
	}

	function typeLabel(value) {
		return TYPE_LABELS[value] || 'Projet';
	}

	function initials(title) {
		const words = text(title, 'Projet')
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '')
			.split(/\s+/)
			.filter(Boolean);
		return (words[0]?.[0] || 'J') + (words[1]?.[0] || words[0]?.[1] || 'N');
	}

	function coverGradient(title) {
		let hash = 0;
		for (const char of String(title)) hash = (hash * 31 + char.codePointAt(0)) % 360;
		const hue = hash;
		return `linear-gradient(135deg, hsl(${hue} 62% 24%), hsl(${(hue + 48) % 360} 72% 12%))`;
	}

	function projectAuthors(project) {
		return Array.isArray(project.authors)
			? project.authors.filter((author) => typeof author === 'string' && author.trim())
			: [];
	}

	function projectYear(project) {
		const raw = text(project.year);
		const match = raw.match(/^(20\d{2})/);
		return match ? match[1] : raw;
	}

	function card(project) {
		const article = document.createElement('article');
		article.className = 'card';

		const cover = document.createElement('div');
		cover.className = 'card__cover';
		cover.style.setProperty('--cover', coverGradient(text(project.title, 'Projet')));

		const thumbnail = safeUrl(project.thumbnailUrl);
		if (thumbnail) {
			const image = document.createElement('img');
			image.src = thumbnail;
			image.alt = '';
			image.loading = 'lazy';
			image.decoding = 'async';
			cover.append(image);
		} else {
			const placeholder = document.createElement('div');
			placeholder.className = 'card__placeholder';
			const mark = document.createElement('span');
			mark.className = 'card__initials';
			mark.textContent = initials(project.title);
			placeholder.append(mark);
			cover.append(placeholder);
		}

		const badge = document.createElement('span');
		badge.className = 'card__type';
		badge.textContent = typeLabel(project.type);
		cover.append(badge);

		const body = document.createElement('div');
		body.className = 'card__body';

		const title = document.createElement('h3');
		title.className = 'card__title';
		const titleText = text(project.title, 'Projet sans titre');
		const mainUrl = safeUrl(project.url) || safeUrl(project.videoUrl);
		if (mainUrl) {
			const link = document.createElement('a');
			link.href = mainUrl;
			link.target = '_blank';
			link.rel = 'noopener noreferrer';
			link.textContent = titleText;
			title.append(link);
		} else {
			title.textContent = titleText;
		}

		const description = document.createElement('p');
		description.className = 'card__desc';
		description.textContent = text(
			project.description,
			'Projet réalisé en spécialité NSI.'
		);

		const meta = document.createElement('div');
		meta.className = 'card__meta';
		const authors = projectAuthors(project);
		if (authors.length) {
			const authorsEl = document.createElement('span');
			authorsEl.className = 'card__authors';
			authorsEl.textContent = authors.join(', ');
			meta.append(authorsEl);
		}
		const classCode = text(project.classCode);
		const year = projectYear(project);
		if (classCode || year) {
			const context = document.createElement('span');
			context.textContent = [classCode, year].filter(Boolean).join(' · ');
			meta.append(context);
		}

		const actions = document.createElement('div');
		actions.className = 'card__actions';
		const gameUrl = safeUrl(project.url);
		const videoUrl = safeUrl(project.videoUrl);
		if (gameUrl) {
			const play = document.createElement('a');
			play.className = 'button';
			play.href = gameUrl;
			play.target = '_blank';
			play.rel = 'noopener noreferrer';
			play.textContent = 'Jouer';
			actions.append(play);
		}
		if (videoUrl) {
			const watch = document.createElement('a');
			watch.className = 'button button--ghost';
			watch.href = videoUrl;
			watch.target = '_blank';
			watch.rel = 'noopener noreferrer';
			watch.textContent = 'Voir la vidéo';
			actions.append(watch);
		}

		body.append(title, description, meta, actions);
		article.append(cover, body);
		return article;
	}

	function emptyState() {
		const box = document.createElement('div');
		box.className = 'empty';
		box.innerHTML = `
			<div class="empty__icon" aria-hidden="true">▶</div>
			<h3>La galerie se prépare</h3>
			<p>
				Les projets publiés par le professeur apparaîtront ici automatiquement.
				En attendant, retrouve les œuvres génératives sur
				<a href="https://art.nsi.xyz/">art.nsi.xyz</a>.
			</p>
		`;
		return box;
	}

	function errorState(message) {
		const box = document.createElement('div');
		box.className = 'error';
		const paragraph = document.createElement('p');
		paragraph.textContent = message;
		const retry = document.createElement('button');
		retry.className = 'button button--ghost';
		retry.type = 'button';
		retry.textContent = 'Réessayer';
		retry.addEventListener('click', () => load());
		box.append(paragraph, retry);
		return box;
	}

	function updateFilters() {
		const years = [...new Set(state.projects.map(projectYear).filter(Boolean))].sort().reverse();
		const classes = [...new Set(state.projects.map((project) => text(project.classCode)).filter(Boolean))]
			.sort((a, b) => a.localeCompare(b, 'fr'));

		for (const select of [yearFilter, classFilter]) {
			const current = select.value;
			select.replaceChildren(new Option('Toutes', 'all'));
			const values = select === yearFilter ? years : classes;
			for (const value of values) select.append(new Option(value, value));
			select.value = values.includes(current) ? current : 'all';
		}
		state.year = yearFilter.value;
		state.classCode = classFilter.value;
	}

	function visibleProjects() {
		const query = state.query.toLocaleLowerCase('fr');
		return state.projects.filter((project) => {
			const year = projectYear(project);
			const classCode = text(project.classCode);
			if (state.year !== 'all' && year !== state.year) return false;
			if (state.classCode !== 'all' && classCode !== state.classCode) return false;
			if (!query) return true;
			const haystack = [
				text(project.title),
				text(project.description),
				classCode,
				year,
				...projectAuthors(project),
			]
				.join(' ')
				.toLocaleLowerCase('fr');
			return haystack.includes(query);
		});
	}

	function render() {
		const projects = visibleProjects();
		grid.replaceChildren();
		grid.setAttribute('aria-busy', 'false');

		if (!state.projects.length) {
			grid.append(emptyState());
			return;
		}
		if (!projects.length) {
			const box = document.createElement('div');
			box.className = 'empty';
			const title = document.createElement('h3');
			title.textContent = 'Aucun projet ne correspond';
			const paragraph = document.createElement('p');
			paragraph.textContent = 'Essaie un autre mot-clé, une autre année ou une autre classe.';
			box.append(title, paragraph);
			grid.append(box);
			return;
		}
		const fragment = document.createDocumentFragment();
		for (const project of projects) fragment.append(card(project));
		grid.append(fragment);
	}

	function renderCount() {
		const total = state.projects.length;
		const shown = visibleProjects().length;
		count.textContent = total
			? `${total} projet${total > 1 ? 's' : ''} publié${total > 1 ? 's' : ''}`
			: 'Aucun projet publié pour l’instant';
		if (!total) {
			subtitle.textContent = 'La galerie ouvrira dès que les premiers projets seront publiés.';
		} else if (shown === total) {
			subtitle.textContent = 'Tous les projets validés par le professeur.';
		} else {
			subtitle.textContent = `${shown} projet${shown > 1 ? 's' : ''} affiché${shown > 1 ? 's' : ''} sur ${total}.`;
		}
	}

	async function load() {
		status.textContent = 'Chargement des projets…';
		grid.setAttribute('aria-busy', 'true');
		grid.replaceChildren();
		const skeleton = document.createElement('div');
		skeleton.className = 'skeleton';
		skeleton.setAttribute('aria-hidden', 'true');
		grid.append(skeleton);
		try {
			const response = await fetch(API_URL, {
				headers: { accept: 'application/json' },
			});
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			const payload = await response.json();
			if (!payload || !Array.isArray(payload.projects)) {
				throw new Error('Réponse inattendue');
			}
			state.projects = payload.projects
				.filter((project) => project && typeof project === 'object')
				.sort(
					(a, b) =>
						Number(a.order ?? 0) - Number(b.order ?? 0) ||
						text(a.title).localeCompare(text(b.title), 'fr')
				);
			state.loaded = true;
			updateFilters();
			status.textContent = '';
			renderCount();
			render();
		} catch (error) {
			state.projects = [];
			state.loaded = false;
			status.textContent = '';
			count.textContent = 'Galerie indisponible';
			subtitle.textContent = 'Impossible de charger les projets pour le moment.';
			grid.replaceChildren(
				errorState('La galerie ne répond pas. Vérifie ta connexion puis réessaie.')
			);
			grid.setAttribute('aria-busy', 'false');
			console.error('[jeux] chargement impossible', error);
		}
	}

	yearFilter.addEventListener('change', () => {
		state.year = yearFilter.value;
		renderCount();
		render();
	});
	classFilter.addEventListener('change', () => {
		state.classCode = classFilter.value;
		renderCount();
		render();
	});

	let debounce;
	search.addEventListener('input', () => {
		clearTimeout(debounce);
		debounce = setTimeout(() => {
			state.query = search.value.trim();
			renderCount();
			render();
		}, 120);
	});

	load();
})();
