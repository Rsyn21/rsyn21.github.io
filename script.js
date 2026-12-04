(() => {
  if (typeof SITE !== "object" || SITE === null) return;

  const name = (SITE.name || "").trim();
  const bio = (SITE.bio || "").trim();
  const avatar = (SITE.avatar || "").trim();
  const links = Array.isArray(SITE.links) ? SITE.links : [];

  if (name) document.title = name;

  const avatarEl = document.getElementById("avatar");
  if (avatarEl) {
    if (avatar) avatarEl.src = avatar;
    avatarEl.alt = name ? `Foto profil ${name}` : "Foto profil";
  }

  const nameEl = document.getElementById("name");
  if (nameEl) nameEl.textContent = name;

  const bioEl = document.getElementById("bio");
  if (bioEl) {
    bioEl.textContent = bio;
    bioEl.hidden = !bio;
  }

  const listEl = document.getElementById("links");
  if (!listEl) return;

  const EXIT_MS = 100;
  const ENTER_MS = 130;
  const STAGGER_MS = 40;
  const MAX_STAGGER_INDEX = 4;

  let currentFolder = null;
  let isAnimating = false;
  let expectedHash = null;
  let activeDownload = null;

  const slugify = (text) =>
    String(text || "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");

  const findFolderByHash = (hash) => {
    const target = (hash || "").replace(/^#/, "").trim().toLowerCase();
    if (!target) return null;
    return links.find((item) => Array.isArray(item?.children) && slugify(item.label) === target) || null;
  };

  const prefersReducedMotion = () =>
    typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const appendLabel = (el, label, icon) => {
    const cleanIcon = typeof icon === "string" ? icon.trim() : "";
    if (cleanIcon) {
      const iconSpan = document.createElement("span");
      iconSpan.textContent = cleanIcon;
      iconSpan.setAttribute("aria-hidden", "true");
      el.appendChild(iconSpan);
    }
    const labelSpan = document.createElement("span");
    labelSpan.textContent = label;
    el.appendChild(labelSpan);
  };

  const setPanelState = (entry, isOpen) => {
    entry.btn.setAttribute("aria-expanded", String(isOpen));
    entry.panel.classList.toggle("is-open", isOpen);
    entry.panel.setAttribute("aria-hidden", String(!isOpen));
    for (const link of entry.links) {
      link.tabIndex = isOpen ? 0 : -1;
    }
  };

  const toggleDownload = (entry) => {
    if (isAnimating) return;
    if (activeDownload && activeDownload.btn === entry.btn) {
      setPanelState(activeDownload, false);
      activeDownload = null;
      return;
    }
    if (activeDownload) {
      setPanelState(activeDownload, false);
    }
    setPanelState(entry, true);
    activeDownload = entry;
  };

  const render = (items, { isChild = false } = {}) => {
    listEl.innerHTML = "";
    activeDownload = null;
    let index = 0;

    if (isChild) {
      const li = document.createElement("li");
      li.style.setProperty("--i", index++);
      const backBtn = document.createElement("button");
      backBtn.type = "button";
      backBtn.className = "link-btn link-btn--back";
      backBtn.setAttribute("aria-label", "Kembali ke menu utama");
      backBtn.textContent = "← Kembali";
      backBtn.addEventListener("click", goBack);
      li.appendChild(backBtn);
      listEl.appendChild(li);
    }

    for (const item of items) {
      if (Array.isArray(item?.children)) {
        const li = document.createElement("li");
        li.style.setProperty("--i", index++);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "link-btn";
        appendLabel(btn, (item.label || "Folder").trim(), item.icon);
        btn.addEventListener("click", () => openFolder(item));
        li.appendChild(btn);
        listEl.appendChild(li);
        continue;
      }

      const github = typeof item?.github === "string" ? item.github.trim() : "";
      const gdrive = typeof item?.gdrive === "string" ? item.gdrive.trim() : "";

      if (isChild && (github || gdrive)) {
        const li = document.createElement("li");
        const itemIndex = index++;
        li.style.setProperty("--i", itemIndex);

        const panelId = `dl-panel-${itemIndex}`;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "link-btn";
        btn.setAttribute("aria-expanded", "false");
        btn.setAttribute("aria-controls", panelId);
        appendLabel(btn, (item.label || "Download").trim(), item.icon);

        const panel = document.createElement("div");
        panel.id = panelId;
        panel.className = "dl-panel";
        panel.setAttribute("aria-hidden", "true");

        const inner = document.createElement("div");
        inner.className = "dl-panel-inner";

        const panelLinks = [];
        const sources = [
          { url: github, text: "Download via GitHub" },
          { url: gdrive, text: "Download via Google Drive" }
        ];
        for (const src of sources) {
          if (!src.url) continue;
          const a = document.createElement("a");
          a.className = "dl-link";
          a.href = src.url;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          a.tabIndex = -1;
          a.textContent = src.text;
          inner.appendChild(a);
          panelLinks.push(a);
        }

        panel.appendChild(inner);
        const entry = { btn, panel, links: panelLinks };
        btn.addEventListener("click", () => toggleDownload(entry));

        li.appendChild(btn);
        li.appendChild(panel);
        listEl.appendChild(li);
        continue;
      }

      const url = typeof item?.url === "string" ? item.url.trim() : "";
      if (!url) continue;

      const li = document.createElement("li");
      li.style.setProperty("--i", index++);
      const a = document.createElement("a");
      a.className = "link-btn";
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      appendLabel(a, (item.label || url).trim(), item.icon);
      li.appendChild(a);
      listEl.appendChild(li);
    }
  };

  const focusFirstButton = () => {
    const first = listEl.querySelector(".link-btn");
    if (first && typeof first.focus === "function") {
      first.focus({ preventScroll: true });
    }
  };

  const transitionTo = (folder, direction) => {
    const items = folder ? folder.children : links;
    const isChild = Boolean(folder);

    if (prefersReducedMotion()) {
      currentFolder = folder;
      render(items, { isChild });
      focusFirstButton();
      return;
    }

    isAnimating = true;
    const startHeight = listEl.offsetHeight;
    if (startHeight > 0) listEl.style.minHeight = `${startHeight}px`;

    const exitClass = direction === "forward" ? "exit-left" : "exit-right";
    const enterClass = direction === "forward" ? "enter-from-right" : "enter-from-left";

    listEl.classList.add(exitClass);

    window.setTimeout(() => {
      listEl.classList.remove(exitClass);
      listEl.classList.add(enterClass);

      currentFolder = folder;
      render(items, { isChild });

      const endHeight = listEl.scrollHeight;
      if (startHeight > 0 || endHeight > 0) {
        listEl.style.minHeight = `${Math.max(startHeight, endHeight)}px`;
      }

      void listEl.offsetWidth;
      listEl.classList.remove(enterClass);
      focusFirstButton();

      const count = listEl.children.length;
      const enterDuration = Math.min(Math.max(count - 1, 0), MAX_STAGGER_INDEX) * STAGGER_MS + ENTER_MS;

      window.setTimeout(() => {
        listEl.style.minHeight = "";
        isAnimating = false;
        expectedHash = null;
      }, enterDuration);
    }, EXIT_MS);
  };

  const setHash = (nextHash) => {
    if (window.location.hash === nextHash) return;
    expectedHash = nextHash;
    window.location.hash = nextHash;
  };

  function openFolder(folder) {
    if (isAnimating || currentFolder === folder) return;
    const slug = slugify(folder.label);
    if (slug) setHash(`#${slug}`);
    transitionTo(folder, "forward");
  }

  function goBack() {
    if (isAnimating || !currentFolder) return;
    if (window.location.hash) setHash("");
    transitionTo(null, "back");
  }

  window.addEventListener("hashchange", () => {
    if (expectedHash !== null && window.location.hash === expectedHash) {
      expectedHash = null;
      return;
    }
    if (isAnimating) return;

    const nextFolder = findFolderByHash(window.location.hash);
    if (nextFolder === currentFolder) return;
    transitionTo(nextFolder, nextFolder ? "forward" : "back");
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && currentFolder && !isAnimating) {
      goBack();
    }
  });

  currentFolder = findFolderByHash(window.location.hash);
  render(currentFolder ? currentFolder.children : links, { isChild: Boolean(currentFolder) });
})();
