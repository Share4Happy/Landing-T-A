const GS_ID = "1YiZKc8vb9nlNCSlopOXOKmCli1o1HUSvk_Gt4gZds9Y";

function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeUrl(url, allowRelative = true) {
  if (url === null || url === undefined) return "";
  const raw = String(url).trim();
  if (!raw) return "";

  const compact = raw.replace(/[\u0000-\u0020\u007f]+/g, "");
  if (!compact) return "";

  if (compact.startsWith("#")) {
    return allowRelative ? raw : "";
  }

  if (compact.startsWith("//")) {
    return "";
  }

  const schemeMatch = compact.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
  if (schemeMatch) {
    const scheme = schemeMatch[1].toLowerCase();
    if (scheme !== "http" && scheme !== "https") {
      return "";
    }
    try {
      const parsed = new URL(raw);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        return "";
      }
      return parsed.href;
    } catch (error) {
      return "";
    }
  }

  if (!allowRelative || raw.includes("\\")) {
    return "";
  }

  return raw;
}

const ALLOWED_IFRAME_ORIGINS = [
  "https://www.youtube.com/embed/",
  "https://www.youtube-nocookie.com/embed/",
  "https://www.google.com/maps/embed",
  "https://maps.google.com/",
];

function isAllowedIframeSrc(url) {
  const safe = sanitizeUrl(url, false);
  if (!safe || !safe.startsWith("https://")) return "";
  return ALLOWED_IFRAME_ORIGINS.some((prefix) => safe.startsWith(prefix)) ? safe : "";
}

const SANITIZE_ALLOWED_TAGS = new Set([
  "a", "b", "strong", "i", "em", "u", "s", "br", "p", "div", "span",
  "ul", "ol", "li", "h1", "h2", "h3", "h4", "h5", "h6", "blockquote",
  "code", "pre", "img", "iframe", "small", "sub", "sup", "hr",
  "section", "footer", "header", "nav", "table", "thead", "tbody",
  "tr", "th", "td", "figure", "figcaption",
]);

const SANITIZE_STRIP_TAGS = new Set([
  "script", "style", "object", "embed", "applet", "base", "meta",
  "link", "form", "input", "button", "textarea", "select", "svg",
  "math", "noscript", "template",
]);

const SANITIZE_GLOBAL_ATTRS = new Set([
  "class", "id", "title", "alt", "width", "height", "lang", "dir",
  "role", "aria-label", "aria-hidden", "style",
]);

const SANITIZE_TAG_ATTRS = {
  a: new Set(["href", "target", "rel"]),
  img: new Set(["src", "alt", "width", "height", "loading"]),
  iframe: new Set([
    "src", "title", "width", "height", "frameborder", "allow",
    "allowfullscreen", "loading", "referrerpolicy",
  ]),
  td: new Set(["colspan", "rowspan"]),
  th: new Set(["colspan", "rowspan"]),
};

function sanitizeStyleValue(value) {
  if (!value) return "";
  const lower = String(value).toLowerCase();
  if (
    lower.includes("expression(") ||
    lower.includes("url(") ||
    lower.includes("javascript:") ||
    lower.includes("vbscript:") ||
    lower.includes("@import") ||
    lower.includes("behavior:") ||
    lower.includes("-moz-binding")
  ) {
    return "";
  }
  return String(value);
}

function sanitizeHtml(html) {
  if (html === null || html === undefined) return "";
  const input = String(html);
  if (!input) return "";

  if (typeof DOMParser === "undefined") {
    return escapeHtml(input);
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(input, "text/html");
  if (!doc || !doc.body) {
    return escapeHtml(input);
  }

  const cleanNode = (node) => {
    const children = Array.from(node.childNodes || []);
    children.forEach((child) => {
      if (child.nodeType === 8) {
        child.remove();
        return;
      }
      if (child.nodeType !== 1) {
        return;
      }

      const tag = String(child.tagName || "").toLowerCase();
      if (SANITIZE_STRIP_TAGS.has(tag)) {
        child.remove();
        return;
      }

      if (tag === "iframe") {
        const safeSrc = isAllowedIframeSrc(child.getAttribute("src"));
        if (!safeSrc) {
          child.remove();
          return;
        }
        const iframeAttrs = Array.from(child.attributes || []);
        iframeAttrs.forEach((attr) => {
          const name = attr.name.toLowerCase();
          if (name.startsWith("on") || !SANITIZE_TAG_ATTRS.iframe.has(name)) {
            child.removeAttribute(attr.name);
          }
        });
        child.setAttribute("src", safeSrc);
        return;
      }

      if (!SANITIZE_ALLOWED_TAGS.has(tag)) {
        cleanNode(child);
        const parent = child.parentNode;
        if (parent) {
          while (child.firstChild) {
            parent.insertBefore(child.firstChild, child);
          }
          parent.removeChild(child);
        }
        return;
      }

      const allowedForTag = SANITIZE_TAG_ATTRS[tag];
      const attrs = Array.from(child.attributes || []);
      let hasBlankTarget = false;

      attrs.forEach((attr) => {
        const name = attr.name.toLowerCase();
        const value = attr.value;

        if (name.startsWith("on") || name === "srcdoc" || name === "formaction" || name === "xlink:href" || name === "action") {
          child.removeAttribute(attr.name);
          return;
        }

        if (!SANITIZE_GLOBAL_ATTRS.has(name) && !(allowedForTag && allowedForTag.has(name))) {
          child.removeAttribute(attr.name);
          return;
        }

        if (name === "href" || name === "src") {
          const safeUrl = sanitizeUrl(value, true);
          if (!safeUrl) {
            child.removeAttribute(attr.name);
          } else {
            child.setAttribute(attr.name, safeUrl);
          }
        } else if (name === "target") {
          if (value === "_blank") {
            hasBlankTarget = true;
          } else if (value !== "_self") {
            child.removeAttribute(attr.name);
          }
        } else if (name === "style") {
          const safeStyle = sanitizeStyleValue(value);
          if (!safeStyle) {
            child.removeAttribute(attr.name);
          } else {
            child.setAttribute(attr.name, safeStyle);
          }
        }
      });

      if (tag === "a" && hasBlankTarget) {
        child.setAttribute("rel", "noopener noreferrer");
      }

      cleanNode(child);
    });
  };

  cleanNode(doc.body);
  return doc.body.innerHTML;
}

function extractYouTubeId(url) {
  if (!url) return null;
  const match = String(url).match(
    /(?:(?:youtube(?:-nocookie)?\.com)\/(?:embed\/|shorts\/|live\/|watch\?(?:[^#]*&)?v=)|youtu\.be\/)([A-Za-z0-9_-]{11})/
  );
  return match ? match[1] : null;
}

function buildDotsSvg() {
  let circles = "";
  for (let row = 0; row < 9; row++) {
    const y = 1383 + row * 25;
    for (let col = 0; col < 11; col++) {
      const x = 1634 + col * 25;
      circles += `<circle cx="2.5" cy="2.5" r="2.5" transform="translate(${x} ${y})" fill="url(#decorator-bg-2)"/>`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="255" height="205" viewBox="0 0 255 205" aria-hidden="true"><g transform="translate(-1634 -1383)">${circles}</g></svg>`;
}

function formatParagraphsHtml(text) {
  if (!text) return "";
  return String(text)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => `<p>${sanitizeHtml(line)}</p>`)
    .join("");
}

function isSafeCssColor(value) {
  if (!value) return false;
  const v = String(value).trim();
  return /^#[0-9a-fA-F]{3,8}$|^(?:rgb|rgba|hsl|hsla)\([0-9.,%\s]+\)$|^[a-zA-Z]+$/.test(v);
}

function refreshScrollOptimizer() {
  if (window.ScrollOptimizer && typeof window.ScrollOptimizer.refresh === "function") {
    window.ScrollOptimizer.refresh();
  }
}

// load colors
if (typeof fetchSheet !== "undefined" && typeof document !== "undefined") {
  fetchSheet
    .fetch({
      gSheetId: GS_ID,
      wSheetName: "colors",
    })
    .then((rows) => {
      if (!Array.isArray(rows) || !rows.length) return;

      rows.forEach((row) => {
        if (row && row.id && /^[A-Za-z0-9_-]+$/.test(String(row.id)) && isSafeCssColor(row.color)) {
          document.documentElement.style.setProperty("--color-" + row.id, String(row.color).trim());
        }
      });

      const gradient1 = rows.find((row) => row && row.id == "gradient-1");
      const gradient2 = rows.find((row) => row && row.id == "gradient-2");
      const dots = rows.find((row) => row && row.id == "dots");

      const stop1 = document.querySelector("#decorator-bg > stop:nth-child(1)");
      const stop2 = document.querySelector("#decorator-bg > stop:nth-child(2)");
      const dotStop1 = document.querySelector("#decorator-bg-2 > stop:nth-child(1)");
      const dotStop2 = document.querySelector("#decorator-bg-2 > stop:nth-child(2)");

      if (stop1 && gradient1 && isSafeCssColor(gradient1.color)) {
        stop1.setAttribute("stop-color", String(gradient1.color).trim());
      }
      if (stop2 && gradient2 && isSafeCssColor(gradient2.color)) {
        stop2.setAttribute("stop-color", String(gradient2.color).trim());
      }
      if (dotStop1 && dots && isSafeCssColor(dots.color)) {
        dotStop1.setAttribute("stop-color", String(dots.color).trim());
      }
      if (dotStop2 && dots && isSafeCssColor(dots.color)) {
        dotStop2.setAttribute("stop-color", String(dots.color).trim());
      }
    })
    .catch((err) => {
      console.error("Failed to load color configuration:", err);
    });

  // load content
  fetchSheet
    .fetch({
      gSheetId: GS_ID,
      wSheetName: "sum",
    })
    .then((rows) => {
      if (!Array.isArray(rows) || !rows.length) return;

      const content = {};
      rows.forEach((row) => {
        if (!row || !row.section) return;
        const key = row.section;
        if (!Object.prototype.hasOwnProperty.call(content, key)) {
          content[key] = [];
        }
        content[key].push(row);
      });

      // document title
      if (content.document && content.document[0] && content.document[0].title) {
        document.title = String(content.document[0].title);
      }

      // logo (sticky class itself is owned by scroll-optimization.js)
      const DEFAULT_LOGO_LIGHT = "assets/images/logo-s4h-light.png";
      const DEFAULT_LOGO_COLOR = "assets/images/logo-s4h.png";
      const KNOWN_BROKEN_LOGO_URLS = new Set([
        "https://lh3.googleusercontent.com/d/1a8zCPeik36ZdDvZii2V4yjP5kkPdtRD1",
      ]);

      const logos = content.logo && content.logo[0] ? content.logo[0] : null;
      const rawLogo1 = logos ? sanitizeUrl(logos.logo1, true) : "";
      const rawLogo2 = logos ? sanitizeUrl(logos.logo2, true) : "";
      let safeLogo1 = rawLogo1 && !KNOWN_BROKEN_LOGO_URLS.has(rawLogo1) ? rawLogo1 : DEFAULT_LOGO_LIGHT;
      let safeLogo2 = rawLogo2 && !KNOWN_BROKEN_LOGO_URLS.has(rawLogo2) ? rawLogo2 : DEFAULT_LOGO_COLOR;
      const headerNavbar = document.querySelector(".header_navbar");
      const headerLogoImg = headerNavbar ? headerNavbar.querySelector("img") : null;

      if (headerLogoImg) {
        headerLogoImg.addEventListener("error", () => {
          const isStickyNow = (window.pageYOffset || document.documentElement.scrollTop) > 20;
          const fallback = isStickyNow ? DEFAULT_LOGO_COLOR : DEFAULT_LOGO_LIGHT;
          if (headerLogoImg.getAttribute("src") !== fallback) {
            safeLogo1 = DEFAULT_LOGO_LIGHT;
            safeLogo2 = DEFAULT_LOGO_COLOR;
            headerLogoImg.src = fallback;
          }
        });

        let isHeaderSticky = null;
        let logoScrollPending = false;
        const syncHeaderLogo = () => {
          logoScrollPending = false;
          const shouldBeSticky = (window.pageYOffset || document.documentElement.scrollTop) > 20;
          if (shouldBeSticky === isHeaderSticky) return;
          isHeaderSticky = shouldBeSticky;

          const nextLogo = shouldBeSticky ? safeLogo2 : safeLogo1;
          if (nextLogo && headerLogoImg.getAttribute("src") !== nextLogo) {
            headerLogoImg.src = nextLogo;
          }
        };

        syncHeaderLogo();
        window.addEventListener(
          "scroll",
          () => {
            if (!logoScrollPending) {
              logoScrollPending = true;
              requestAnimationFrame(syncHeaderLogo);
            }
          },
          { passive: true }
        );
      }

      // nav items
      const navEl = document.querySelector("#nav");
      const nav2El = document.querySelector("#nav-2");
      let navHtml = "";
      let nav2Html = "";

      if (Array.isArray(content.nav)) {
        content.nav.forEach((row) => {
          if (!row) return;
          const safeHref = sanitizeUrl(row.navLink, true) || "#";
          const safeName = escapeHtml(row.navName);
          const rawTarget = String(row.navTarget || "").trim();
          const isBlank = rawTarget === "_blank";
          const targetAttr = isBlank ? ' target="_blank" rel="noopener noreferrer"' : rawTarget === "_self" ? ' target="_self"' : "";

          navHtml += `
            <li class="nav-item">
              <a class="page-scroll" href="${escapeHtml(safeHref)}"${targetAttr}>${safeName}</a>
            </li>
          `;

          nav2Html += `
            <li>
              <a
                class="main-btn main-btn-2 wow fadeInUp page-scroll"
                data-wow-duration="1.3s"
                data-wow-delay="1.4s"
                href="${escapeHtml(safeHref)}"${targetAttr}
                >${safeName}</a
              >
            </li>
          `;

          if (row.navDescription && /^#[A-Za-z0-9_-]+$/.test(safeHref)) {
            const sectionTitle = document.querySelector(`${safeHref} h4`);
            if (sectionTitle) {
              sectionTitle.innerHTML = sanitizeHtml(row.navDescription);
            }
          }
        });
      }

      navHtml += `
        <li class="nav-item">
          <a id="huong-nghiep-link" class="page-scroll attention-grabbing" href="#" style="font-weight: bold; text-transform: uppercase; color: #FFD700;">Hướng nghiệp</a>
        </li>
        <li class="nav-item">
          <button type="button" class="dks">Đăng ký</button>
        </li>
      `;

      if (navEl) {
        navEl.innerHTML = navHtml;
      }
      if (nav2El) {
        nav2El.innerHTML = nav2Html;
      }

      refreshScrollOptimizer();

      const careerLink = document.getElementById("huong-nghiep-link");
      if (careerLink) {
        careerLink.addEventListener("click", function (event) {
          event.preventDefault();
          if (sessionStorage.getItem("agentRequestData")) {
            window.location.href = "agent_result.html";
          } else {
            window.location.href = "agent.html";
          }
        });
      }

      const registerBtn = document.querySelector(".dks");
      if (registerBtn) {
        registerBtn.addEventListener("click", () => {
          window.open(
            "https://docs.google.com/forms/d/e/1FAIpQLSfLYsc03MWMN94UbCUYwBOIT2Q1AnnvHg0h9DphmWu6y0eUhg/viewform?usp=sf_link",
            "_blank",
            "noopener,noreferrer"
          );
        });
      }

      if (window.$) {
        $(function () {
          $('a.page-scroll[href*="#"]:not([href="#"])').on("click", function () {
            if (
              location.pathname.replace(/^\//, "") == this.pathname.replace(/^\//, "") &&
              location.hostname == this.hostname
            ) {
              let target = $(this.hash);
              target = target.length ? target : $("[name=" + this.hash.slice(1) + "]");

              if (target.length) {
                $("html, body").animate({ scrollTop: target.offset().top - 50 }, 1200, "easeInOutExpo");
                return false;
              }
            }
          });
        });
      }

      // header
      if (content.header && content.header[0]) {
        const header = content.header[0];
        const headerTitleEl = document.querySelector("#header-title");
        if (headerTitleEl) {
          headerTitleEl.innerHTML = sanitizeHtml(header.title || "");
        }

        const headerDescEl = document.querySelector("#home > div.container > div > div > div > div");
        if (headerDescEl) {
          headerDescEl.innerHTML = formatParagraphsHtml(header.description || "");
        }

        const headerImageUrl = sanitizeUrl(header.resourceUrl, true) || "assets/images/header_app.png";
        const headerAppEl = document.querySelector("#header-app");
        if (headerAppEl) {
          headerAppEl.innerHTML = `
            <div class="image wow fadeInRightBig" data-wow-duration="1.3s" data-wow-delay="1.8s">
              <img src="${escapeHtml(headerImageUrl)}" alt="header App" width="400" height="600" />
              <div class="dots">${buildDotsSvg()}</div>
            </div>
          `;
        }
      }

      // about
      if (content.about && content.about[0]) {
        const about = content.about[0];
        const aboutTitleEl = document.querySelector("#about > div > div > div:nth-child(2) > div > div > h4");
        if (aboutTitleEl) {
          aboutTitleEl.innerHTML = sanitizeHtml(about.title || "");
        }
        const aboutDescEl = document.querySelector("#about-description");
        if (aboutDescEl) {
          aboutDescEl.innerHTML = formatParagraphsHtml(about.description || "");
        }
        const aboutImgEl = document.querySelector("#about > div > div > div.col-lg-6.col-md-9 > div > img.image");
        const safeAboutUrl = sanitizeUrl(about.resourceUrl, true);
        if (aboutImgEl && safeAboutUrl) {
          aboutImgEl.src = safeAboutUrl;
        }
      }

      // timeline
      const timelineEl = document.querySelector("#timeline");
      if (timelineEl && Array.isArray(content.timeline)) {
        let timelineHtml = "";
        content.timeline.forEach((row) => {
          if (!row) return;
          timelineHtml += `
            <div class="py-3 col-lg-4 col-md-8 col-sm-10">
              <div
                class="h-100 single_pricing text-center pricing_color_1 wow fadeInUp"
                data-wow-duration="1.3s"
                data-wow-delay="0.2s"
                style="border-top: 3px solid var(--color-1)">
                <div class="pricing_top_bar">
                  <h4 class="title" style="color: var(--color-1)">${escapeHtml(row.eventLeading)}</h4>
                  <span class="price" style="color: var(--color-1)">${escapeHtml(row.eventDate)}</span>
                </div>
                <div class="pricing_list px-4 text-left">
                  <ul>
          `;

          String(row.eventDetail || "")
            .split(/\r?\n/)
            .forEach((detail) => {
              const target = /(\d{1,2}\s?(:|giờ|h|g)\s?\d{0,2}( - | đến )?\d{0,2}\s?(:|gio|h|g)?\s?\d{0,2}): (.*)/.exec(detail);
              if (target) {
                timelineHtml += `<li><strong style="color: var(--color-1)">${escapeHtml(target[1])}:&nbsp;</strong>${escapeHtml(target[5])}</li>`;
              } else {
                timelineHtml += `<li>${escapeHtml(detail)}</li>`;
              }
            });

          timelineHtml += `</ul></div></div></div>`;
        });

        timelineEl.innerHTML = timelineHtml;
      }

      // video (click-to-load facade for YouTube)
      const videoContainer = document.querySelector("#video div:nth-child(2)");
      if (videoContainer && Array.isArray(content.video)) {
        let videoHtml = "";
        content.video.forEach((row) => {
          if (!row) return;
          const safeTitle = escapeHtml(row.title);
          const rawUrl = row.resourceUrl || "";
          const ytId = extractYouTubeId(rawUrl);

          if (ytId) {
            const embedUrl = `https://www.youtube.com/embed/${ytId}?autoplay=1&rel=0`;
            videoHtml += `
              <div class="video-item-container" title="${safeTitle}">
                <button type="button" class="youtube-facade" data-embed-url="${escapeHtml(embedUrl)}" data-title="${safeTitle}" aria-label="Phát video ${safeTitle}">
                  <img src="https://i.ytimg.com/vi/${ytId}/hqdefault.jpg" alt="${safeTitle}" loading="lazy" />
                  <span class="youtube-play-btn" aria-hidden="true"></span>
                </button>
              </div>
            `;
          } else {
            const modifiedUrl = typeof modifyVideoUrl === "function" ? modifyVideoUrl(rawUrl) : rawUrl;
            const safeVideoUrl = isAllowedIframeSrc(modifiedUrl);
            if (!safeVideoUrl) return;
            videoHtml += `
              <div class="video-item-container" title="${safeTitle}">
                <iframe
                  src="${escapeHtml(safeVideoUrl)}"
                  title="${safeTitle}"
                  frameborder="0"
                  loading="lazy"
                  allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowfullscreen
                ></iframe>
              </div>
            `;
          }
        });

        videoContainer.innerHTML = videoHtml;

        if (window.$) {
          $(videoContainer).on("click", ".youtube-facade", function () {
            const embedUrl = isAllowedIframeSrc(this.getAttribute("data-embed-url"));
            if (!embedUrl) return;
            const title = this.getAttribute("data-title") || "Video";
            const iframe = document.createElement("iframe");
            iframe.src = embedUrl;
            iframe.title = title;
            iframe.frameBorder = "0";
            iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
            iframe.allowFullscreen = true;
            this.replaceWith(iframe);
          });

          if (videoContainer.children.length > 0 && typeof $.fn.slick === "function") {
            $(videoContainer).slick({
              dots: false,
              infinite: true,
              speed: 300,
              slidesToShow: 1,
              slidesToScroll: 1,
              arrows: true,
              pauseOnHover: false,
              prevArrow: '<span class="prev"><i class="lni lni-arrow-left"></i></span>',
              nextArrow: '<span class="next"><i class="lni lni-arrow-right"></i></span>',
            });
          }
        }
      }

      // gallery
      const galleryEl = document.querySelector("#gallery");
      if (galleryEl && Array.isArray(content.gallery)) {
        let galleryHtml = "";
        content.gallery.forEach((row, i) => {
          if (!row) return;
          const safeSrc = sanitizeUrl(row.resourceUrl, true);
          if (!safeSrc) return;
          galleryHtml += `
            <div class="single_slider">
              <img src="${escapeHtml(safeSrc)}" alt="Screen Shot ${i}" width="300" height="200" loading="lazy" />
            </div>
          `;
        });

        galleryEl.innerHTML = galleryHtml;

        if (window.$ && galleryEl.children.length > 0 && typeof $.fn.slick === "function") {
          $(".screenshot_active").slick({
            dots: false,
            infinite: true,
            speed: 300,
            slidesToShow: 3,
            slidesToScroll: 1,
            arrows: true,
            pauseOnHover: false,
            prevArrow: '<span class="prev"><i class="lni lni-arrow-left"></i></span>',
            nextArrow: '<span class="next"><i class="lni lni-arrow-right"></i></span>',
            responsive: [
              { breakpoint: 1200, settings: { slidesToShow: 2 } },
              { breakpoint: 992, settings: { slidesToShow: 3 } },
              { breakpoint: 768, settings: { slidesToShow: 2 } },
              { breakpoint: 576, settings: { slidesToShow: 1 } },
            ],
          });
        }
      }

      // map
      const mapIframe = document.querySelector("#download iframe");
      if (mapIframe && content.map && content.map[0] && content.map[0].resourceUrl) {
        const safeMapUrl = isAllowedIframeSrc(content.map[0].resourceUrl);
        if (safeMapUrl) {
          mapIframe.src = safeMapUrl;
        }
      }

      // testimonial / participants
      const participantEl = document.querySelector("#participant");
      if (participantEl && Array.isArray(content.testimonial)) {
        let testimonialHtml = "";
        content.testimonial.forEach((row) => {
          if (!row) return;
          const safeSrc = sanitizeUrl(row.resourceUrl, true);
          if (!safeSrc) return;
          const safeAlt = escapeHtml(row.title || row.name || "Đối tác");
          testimonialHtml += `<img class="participant-logo" src="${escapeHtml(safeSrc)}" alt="${safeAlt}" loading="lazy">`;
        });
        participantEl.innerHTML = testimonialHtml;

        if (window.$ && participantEl.children.length > 0 && typeof $.fn.slick === "function") {
          $("#participant").slick({
            slidesToShow: 4,
            slidesToScroll: 1,
            autoplay: true,
            autoplaySpeed: 2000,
            prevArrow: false,
            nextArrow: false,
            responsive: [
              { breakpoint: 992, settings: { slidesToShow: 3 } },
              { breakpoint: 768, settings: { slidesToShow: 2 } },
              { breakpoint: 576, settings: { slidesToShow: 1 } },
            ],
          });
        }
      }

      const renderPostCards = (items) => {
        if (!Array.isArray(items)) return "";
        let html = "";
        items.forEach((row) => {
          if (!row) return;
          const safeImageUrl = sanitizeUrl(row.postImageUrl, true);
          const safePostLink = sanitizeUrl(row.postLink, true) || "#";
          const safeTitle = escapeHtml(row.postTitle);
          const safeDesc = escapeHtml(row.postDescription);
          const safeDate = escapeHtml(row.postCreatedAt);
          const imgTag = safeImageUrl
            ? `<img src="${escapeHtml(safeImageUrl)}" alt="${safeTitle || "blog"}" width="350" height="250" loading="lazy" />`
            : "";

          html += `
            <div class="col-lg-4 col-md-8">
              <div class="single_blog blog_1 mt-30 wow fadeInUp" data-wow-duration="1.3s" data-wow-delay="0.2s">
                <div class="blog_image">${imgTag}</div>
                <div class="blog_content">
                  <div class="blog_meta d-flex justify-content-between">
                    <div class="meta_date">
                      <span>${safeDate}</span>
                    </div>
                    <div class="meta_like"></div>
                  </div>
                  <h4 class="blog_title">
                    <a target="_blank" rel="noopener noreferrer" href="${escapeHtml(safePostLink)}">${safeTitle}</a>
                  </h4>
                  <p>${safeDesc}</p>
                  <a target="_blank" rel="noopener noreferrer" href="${escapeHtml(safePostLink)}" class="main-btn">Xem Thêm</a>
                </div>
              </div>
            </div>
          `;
        });
        return html;
      };

      const initPostSlider = (selector) => {
        if (!window.$ || typeof $.fn.slick !== "function") return;
        const el = document.querySelector(selector);
        if (!el || el.children.length === 0) return;
        $(selector).slick({
          slidesToShow: 3,
          slidesToScroll: 1,
          arrows: true,
          speed: 300,
          infinite: true,
          autoplaySpeed: 2000,
          prevArrow: '<span class="prev"><i class="lni lni-arrow-left"></i></span>',
          nextArrow: '<span class="next"><i class="lni lni-arrow-right"></i></span>',
          autoplay: true,
          responsive: [
            { breakpoint: 991, settings: { slidesToShow: 2 } },
            { breakpoint: 767, settings: { slidesToShow: 1 } },
          ],
        });
      };

      // news
      const blogItemsEl = document.querySelector("#blog-items");
      if (blogItemsEl && Array.isArray(content.news)) {
        blogItemsEl.innerHTML = renderPostCards(content.news);
        initPostSlider("#blog-items");
      }

      // blogs
      const newItemsEl = document.querySelector("#new-items");
      if (newItemsEl && Array.isArray(content.blogs)) {
        newItemsEl.innerHTML = renderPostCards(content.blogs);
        initPostSlider("#new-items");
      }

      // footer (do NOT use raw outerHTML or destructive replaceAll(/""/g, '"'))
      const footerEl = document.querySelector("#footer");
      if (footerEl && content.footer && content.footer[0] && content.footer[0].html) {
        footerEl.innerHTML = sanitizeHtml(content.footer[0].html);
      }

      // refresh scroll-spy section offsets immediately, after frame, and on window.load
      refreshScrollOptimizer();
      if (typeof requestAnimationFrame === "function") {
        requestAnimationFrame(refreshScrollOptimizer);
      }
      if (document.readyState === "complete") {
        refreshScrollOptimizer();
      } else {
        window.addEventListener("load", refreshScrollOptimizer, { once: true });
      }
    })
    .catch((err) => {
      console.error("Failed to load sheet content:", err);
    });
}
