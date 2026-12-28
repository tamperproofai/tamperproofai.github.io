/* ==========================================================================
   Seal Docs — Interactive Static Docs Engine
   Features: Theme toggle, Mobile drawer, Auto TOC + Scroll-Spy,
             Synced Code Tabs, One-click Copy buttons, Cmd+K Search Modal
   ========================================================================== */

(function () {
  "use strict";

  var ROOT = (document.body && document.body.dataset.root) || "./";

  function ready(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else {
      fn();
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function slugify(text) {
    return String(text || "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  /* ------------------------------------------------------------------------
     1. Active Navigation Sync (Sidebar + Top Tabs)
     ------------------------------------------------------------------------ */
  function initActiveNav() {
    var page = document.body.dataset.page;
    var section = document.body.dataset.section;

    if (page) {
      var sideLinks = document.querySelectorAll("[data-nav-page]");
      sideLinks.forEach(function (el) {
        if (el.getAttribute("data-nav-page") === page) {
          el.setAttribute("aria-current", "page");
          el.classList.add("is-active");
        }
      });
    }

    if (section) {
      var topLinks = document.querySelectorAll("[data-section-link]");
      topLinks.forEach(function (el) {
        if (el.getAttribute("data-section-link") === section) {
          el.classList.add("is-active");
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     2. Light / Dark Theme Toggle (persisted in localStorage)
     ------------------------------------------------------------------------ */
  function initThemeToggle() {
    var btn = document.querySelector("[data-theme-toggle]");
    if (!btn) return;

    function syncAria() {
      var isDark = document.documentElement.getAttribute("data-theme") === "dark";
      btn.setAttribute("aria-pressed", isDark ? "true" : "false");
      btn.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
    }

    syncAria();

    btn.addEventListener("click", function () {
      var isDark = document.documentElement.getAttribute("data-theme") === "dark";
      var next = isDark ? "light" : "dark";
      if (next === "dark") {
        document.documentElement.setAttribute("data-theme", "dark");
      } else {
        document.documentElement.removeAttribute("data-theme");
      }
      try {
        localStorage.setItem("seal-docs-theme", next);
      } catch (e) {
        // Ignore storage restrictions
      }
      syncAria();
    });
  }

  /* ------------------------------------------------------------------------
     3. Mobile Sidebar Drawer
     ------------------------------------------------------------------------ */
  function initMobileSidebar() {
    var toggleBtn = document.querySelector(".sidebar-toggle");
    var sidebar = document.getElementById("docs-sidebar");
    var backdrop = document.querySelector("[data-close-sidebar]");
    if (!toggleBtn || !sidebar) return;

    function openDrawer() {
      sidebar.classList.add("is-open");
      if (backdrop) backdrop.hidden = false;
      toggleBtn.setAttribute("aria-expanded", "true");
      document.body.classList.add("sidebar-open");
    }

    function closeDrawer() {
      sidebar.classList.remove("is-open");
      if (backdrop) backdrop.hidden = true;
      toggleBtn.setAttribute("aria-expanded", "false");
      document.body.classList.remove("sidebar-open");
    }

    toggleBtn.addEventListener("click", function () {
      if (sidebar.classList.contains("is-open")) {
        closeDrawer();
      } else {
        openDrawer();
      }
    });

    if (backdrop) {
      backdrop.addEventListener("click", closeDrawer);
    }

    sidebar.addEventListener("click", function (e) {
      if (e.target && e.target.closest("a")) {
        closeDrawer();
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && sidebar.classList.contains("is-open")) {
        closeDrawer();
      }
    });
  }

  /* ------------------------------------------------------------------------
     4. Right-Hand "On this page" TOC + IntersectionObserver Scroll-Spy
     ------------------------------------------------------------------------ */
  function initToc() {
    var tocNav = document.querySelector("[data-toc-list]");
    var tocAside = document.querySelector(".docs-toc");
    var article = document.querySelector(".doc-article");
    if (!tocNav || !article) return;

    var headings = Array.prototype.slice.call(
      article.querySelectorAll("h2, h3")
    ).filter(function (h) {
      return !h.closest(".doc-pager") && !h.closest(".doc-card");
    });

    if (!headings.length) {
      if (tocAside) tocAside.classList.add("is-empty");
      return;
    }

    var usedIds = Object.create(null);
    var linksById = Object.create(null);
    var frag = document.createDocumentFragment();

    headings.forEach(function (h) {
      if (!h.id) {
        var base = slugify(h.textContent) || "section";
        var id = base;
        var n = 2;
        while (usedIds[id] || document.getElementById(id)) {
          id = base + "-" + n++;
        }
        h.id = id;
      }
      usedIds[h.id] = true;

      var a = document.createElement("a");
      a.className = "toc-link " + (h.tagName === "H3" ? "toc-link--h3" : "toc-link--h2");
      a.href = "#" + h.id;
      a.textContent = h.textContent.trim();
      frag.appendChild(a);
      linksById[h.id] = a;
    });

    tocNav.innerHTML = "";
    tocNav.appendChild(frag);

    var activeId = headings[0].id;
    function setActive(id) {
      if (!id || !linksById[id]) return;
      activeId = id;
      Object.keys(linksById).forEach(function (k) {
        linksById[k].classList.toggle("is-active", k === id);
      });
    }

    setActive(activeId);

    if ("IntersectionObserver" in window) {
      var visible = Object.create(null);
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            visible[entry.target.id] = entry.isIntersecting;
          });
          // Pick the first heading currently intersecting, or keep closest above fold
          for (var i = 0; i < headings.length; i++) {
            if (visible[headings[i].id]) {
              setActive(headings[i].id);
              return;
            }
          }
        },
        {
          rootMargin: "-72px 0px -68% 0px",
          threshold: [0, 1]
        }
      );

      headings.forEach(function (h) {
        observer.observe(h);
      });
    }

    // Fallback scroll check for fast scrolling or bottom-of-page headings
    var rafPending = false;
    window.addEventListener(
      "scroll",
      function () {
        if (rafPending) return;
        rafPending = true;
        window.requestAnimationFrame(function () {
          rafPending = false;
          var scrollY = window.scrollY || window.pageYOffset;
          if (scrollY + window.innerHeight >= document.documentElement.scrollHeight - 24) {
            setActive(headings[headings.length - 1].id);
            return;
          }
          var current = headings[0].id;
          for (var i = 0; i < headings.length; i++) {
            if (headings[i].getBoundingClientRect().top <= 110) {
              current = headings[i].id;
            } else {
              break;
            }
          }
          if (current !== activeId) setActive(current);
        });
      },
      { passive: true }
    );
  }

  /* ------------------------------------------------------------------------
     5. Interactive .code-tabs with Cross-Block Group Sync
     ------------------------------------------------------------------------ */
  function initCodeTabs() {
    var containers = Array.prototype.slice.call(document.querySelectorAll(".code-tabs"));
    if (!containers.length) return;

    function activateTab(container, tabKey) {
      var tabs = container.querySelectorAll(".code-tab[data-tab]");
      var panels = container.querySelectorAll(".code-tab-panel[data-tab-panel]");
      var hasMatch = false;

      tabs.forEach(function (t) {
        if (t.getAttribute("data-tab") === tabKey) hasMatch = true;
      });
      if (!hasMatch) return;

      tabs.forEach(function (t) {
        var active = t.getAttribute("data-tab") === tabKey;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", active ? "true" : "false");
        t.setAttribute("tabindex", active ? "0" : "-1");
      });

      panels.forEach(function (p) {
        var active = p.getAttribute("data-tab-panel") === tabKey;
        p.classList.toggle("is-active", active);
        p.hidden = !active;
      });
    }

    function syncGroup(group, tabKey, persist) {
      containers.forEach(function (c) {
        if (c.getAttribute("data-tab-group") === group) {
          activateTab(c, tabKey);
        }
      });
      if (persist && group) {
        try {
          localStorage.setItem("seal-docs-tab:" + group, tabKey);
        } catch (e) {
          // Ignore storage restrictions
        }
      }
    }

    containers.forEach(function (container) {
      var group = container.getAttribute("data-tab-group");
      if (group) {
        try {
          var saved = localStorage.getItem("seal-docs-tab:" + group);
          if (saved) activateTab(container, saved);
        } catch (e) {
          // Ignore
        }
      }

      var tabs = Array.prototype.slice.call(container.querySelectorAll(".code-tab[data-tab]"));
      tabs.forEach(function (tab, idx) {
        tab.addEventListener("click", function () {
          var key = tab.getAttribute("data-tab");
          if (group) {
            syncGroup(group, key, true);
          } else {
            activateTab(container, key);
          }
        });

        tab.addEventListener("keydown", function (e) {
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
          e.preventDefault();
          var nextIdx = e.key === "ArrowRight" ? (idx + 1) % tabs.length : (idx - 1 + tabs.length) % tabs.length;
          tabs[nextIdx].focus();
          tabs[nextIdx].click();
        });
      });
    });
  }

  /* ------------------------------------------------------------------------
     6. One-Click Copy Buttons on Every <pre>
     ------------------------------------------------------------------------ */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        resolve();
      } catch (err) {
        reject(err);
      }
    });
  }

  function initCopyButtons() {
    var pres = document.querySelectorAll(".doc-article pre");
    pres.forEach(function (pre) {
      var parent = pre.parentElement;
      if (!parent) return;

      var wrap;
      if (parent.classList.contains("code-block-wrap")) {
        wrap = parent;
      } else {
        wrap = document.createElement("div");
        wrap.className = "code-block-wrap";
        parent.insertBefore(wrap, pre);
        wrap.appendChild(pre);
      }

      if (wrap.querySelector(".copy-btn")) return;

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "copy-btn";
      btn.textContent = "Copy";
      btn.setAttribute("aria-label", "Copy code to clipboard");

      var resetTimer = null;
      btn.addEventListener("click", function () {
        var code = pre.querySelector("code");
        var text = (code ? code.textContent : pre.textContent) || "";
        copyText(text.replace(/\n$/, "")).then(function () {
          btn.textContent = "Copied";
          btn.classList.add("is-copied");
          if (resetTimer) window.clearTimeout(resetTimer);
          resetTimer = window.setTimeout(function () {
            btn.textContent = "Copy";
            btn.classList.remove("is-copied");
          }, 1800);
        });
      });

      wrap.appendChild(btn);
    });
  }

  /* ------------------------------------------------------------------------
     7. Fast Cmd+K / Ctrl+K / "/" Search Modal
     ------------------------------------------------------------------------ */
  function initSearchModal() {
    var modal = document.getElementById("docs-search-modal");
    if (!modal) return;

    var input = modal.querySelector("[data-search-input]");
    var resultsEl = modal.querySelector("[data-search-results]");
    var openTriggers = document.querySelectorAll("[data-open-search]");
    var closeTriggers = modal.querySelectorAll("[data-close-search]");
    var index = Array.isArray(window.SEAL_DOCS_INDEX) ? window.SEAL_DOCS_INDEX : [];

    var selectedIdx = 0;
    var currentHits = [];

    function resolveUrl(relPath) {
      if (!relPath) return ROOT;
      return ROOT + relPath.replace(/^\/+/, "");
    }

    function highlightText(text, terms) {
      var safe = escapeHtml(text || "");
      if (!terms.length) return safe;
      terms.forEach(function (term) {
        if (term.length < 2) return;
        var re = new RegExp("(" + term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig");
        safe = safe.replace(re, "<mark>$1</mark>");
      });
      return safe;
    }

    function scoreItem(item, query, terms) {
      var title = (item.title || "").toLowerCase();
      var section = (item.section || "").toLowerCase();
      var desc = (item.description || "").toLowerCase();
      var kw = Array.isArray(item.keywords) ? item.keywords.join(" ").toLowerCase() : "";
      var path = (item.path || "").toLowerCase();
      var score = 0;

      if (title === query) score += 120;
      else if (title.indexOf(query) === 0) score += 80;
      else if (title.indexOf(query) !== -1) score += 50;

      if (kw.indexOf(query) !== -1) score += 35;
      if (desc.indexOf(query) !== -1) score += 20;
      if (section.indexOf(query) !== -1) score += 12;
      if (path.indexOf(query) !== -1) score += 10;

      var matchedTerms = 0;
      terms.forEach(function (t) {
        var hit = false;
        if (title.indexOf(t) !== -1) { score += 22; hit = true; }
        if (kw.indexOf(t) !== -1) { score += 14; hit = true; }
        if (desc.indexOf(t) !== -1) { score += 8; hit = true; }
        if (section.indexOf(t) !== -1) { score += 5; hit = true; }
        if (hit) matchedTerms++;
      });

      if (terms.length > 1 && matchedTerms < terms.length) {
        score = Math.floor(score * 0.45);
      }

      return score;
    }

    function renderResults(rawQuery) {
      var query = (rawQuery || "").trim().toLowerCase();
      var terms = query ? query.split(/\s+/).filter(Boolean) : [];

      if (!query) {
        currentHits = index.filter(function (item) {
          return item.path.indexOf("#") === -1;
        }).slice(0, 10);
      } else {
        currentHits = index
          .map(function (item) {
            return { item: item, score: scoreItem(item, query, terms) };
          })
          .filter(function (entry) {
            return entry.score > 0;
          })
          .sort(function (a, b) {
            return b.score - a.score;
          })
          .slice(0, 12)
          .map(function (entry) {
            return entry.item;
          });
      }

      selectedIdx = 0;

      if (!currentHits.length) {
        resultsEl.innerHTML =
          '<div class="search-empty">No matching documentation pages or symbols for <strong>' +
          escapeHtml(rawQuery) +
          "</strong>.</div>";
        return;
      }

      resultsEl.innerHTML = currentHits
        .map(function (item, idx) {
          var cls = "search-result-item" + (idx === selectedIdx ? " is-selected" : "");
          return (
            '<a class="' + cls + '" role="option" aria-selected="' + (idx === selectedIdx ? "true" : "false") +
            '" data-hit-idx="' + idx + '" href="' + escapeHtml(resolveUrl(item.path)) + '">' +
            '<div class="search-result-head">' +
            '<span class="search-result-title">' + highlightText(item.title, terms) + "</span>" +
            '<span class="search-result-section">' + escapeHtml(item.section || "") + "</span>" +
            "</div>" +
            '<div class="search-result-desc">' + highlightText(item.description || "", terms) + "</div>" +
            "</a>"
          );
        })
        .join("");
    }

    function updateSelection(nextIdx) {
      if (!currentHits.length) return;
      selectedIdx = (nextIdx + currentHits.length) % currentHits.length;
      var items = resultsEl.querySelectorAll(".search-result-item");
      items.forEach(function (el, idx) {
        var active = idx === selectedIdx;
        el.classList.toggle("is-selected", active);
        el.setAttribute("aria-selected", active ? "true" : "false");
        if (active) el.scrollIntoView({ block: "nearest" });
      });
    }

    function openModal() {
      modal.hidden = false;
      document.body.classList.add("modal-open");
      renderResults(input ? input.value : "");
      if (input) {
        input.focus();
        input.select();
      }
    }

    function closeModal() {
      modal.hidden = true;
      document.body.classList.remove("modal-open");
    }

    openTriggers.forEach(function (btn) {
      btn.addEventListener("click", openModal);
    });

    closeTriggers.forEach(function (el) {
      el.addEventListener("click", closeModal);
    });

    if (input) {
      input.addEventListener("input", function () {
        renderResults(input.value);
      });

      input.addEventListener("keydown", function (e) {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          updateSelection(selectedIdx + 1);
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          updateSelection(selectedIdx - 1);
        } else if (e.key === "Enter" && currentHits[selectedIdx]) {
          e.preventDefault();
          window.location.href = resolveUrl(currentHits[selectedIdx].path);
        } else if (e.key === "Escape") {
          e.preventDefault();
          closeModal();
        }
      });
    }

    resultsEl.addEventListener("mousemove", function (e) {
      var item = e.target && e.target.closest("[data-hit-idx]");
      if (!item) return;
      var idx = parseInt(item.getAttribute("data-hit-idx"), 10);
      if (!isNaN(idx) && idx !== selectedIdx) {
        updateSelection(idx);
      }
    });

    resultsEl.addEventListener("click", function (e) {
      if (e.target && e.target.closest("a")) {
        closeModal();
      }
    });

    document.addEventListener("keydown", function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (modal.hidden) openModal();
        else closeModal();
        return;
      }

      if (e.key === "Escape" && !modal.hidden) {
        closeModal();
        return;
      }

      if (
        e.key === "/" &&
        modal.hidden &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey
      ) {
        var tag = document.activeElement && document.activeElement.tagName;
        var editable = document.activeElement && document.activeElement.isContentEditable;
        if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT" && !editable) {
          e.preventDefault();
          openModal();
        }
      }
    });
  }

  ready(function () {
    initActiveNav();
    initThemeToggle();
    initMobileSidebar();
    initToc();
    initCodeTabs();
    initCopyButtons();
    initSearchModal();
  });
})();
