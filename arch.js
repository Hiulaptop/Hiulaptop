(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* Progressive scroll reveal */
  const revealEls = document.querySelectorAll('.reveal');
  if (!reduceMotion.matches && 'IntersectionObserver' in window && revealEls.length) {
    document.documentElement.classList.add('js-anim');
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );
    for (const el of revealEls) {
      io.observe(el);
    }
  }

  /* Interactive ThinkAlgo Architecture Diagram */
  const root = document.querySelector('[data-arch-root]');
  if (!root) return;

  const svg = root.querySelector('.arch-svg');
  const packetsLayer = root.querySelector('[data-arch-packets]');
  const tabs = Array.from(root.querySelectorAll('.arch-tab'));
  const playBtn = root.querySelector('[data-arch-play]');
  const resetBtn = root.querySelector('[data-arch-reset]');
  const repoPills = Array.from(root.querySelectorAll('[data-repo-pill]'));
  const svgNodes = Array.from(svg.querySelectorAll('.svg-node'));
  const svgEdges = Array.from(svg.querySelectorAll('.svg-edge'));
  const svgLabels = Array.from(svg.querySelectorAll('.svg-edge-lbl'));

  const inspectorBadge = root.querySelector('[data-inspector-badge]');
  const inspectorTitle = root.querySelector('[data-inspector-title]');
  const inspectorBody = root.querySelector('[data-inspector-body]');
  const inspectorComm = root.querySelector('[data-inspector-comm]');

  const FLOW_INFO = {
    all: {
      badge: 'TOÀN HỆ THỐNG',
      title: '7 repo, một lớp điều phối dùng chung',
      body: 'Phụ huynh tìm hiểu và đăng ký học thử trên trang giới thiệu. Học viên học, nộp code và giáo viên quản lý lớp/đề ngay trên LMS; các app dùng chung thư viện @thinkalgo/ui. Mọi việc nặng — biên dịch, chấm bài trong sandbox, tạo học liệu bằng agent — đều thành job đi qua NATS 6-account và Coordinator tới đúng pool worker. Nexus giữ Control Plane & IAM; Station dựng tất cả.',
      comm: 'Bấm vào từng repo trên sơ đồ hoặc thanh 7 repo phía dưới để xem chi tiết giao tiếp.'
    },
    learning: {
      badge: 'HỌC TẬP, QUẢN LÝ & SSO',
      title: 'Học tập, khu /manage giáo viên và đăng nhập một lần',
      body: 'Người mới bắt đầu ở thinkcode.vn (thinkalgo-landing, trang tĩnh). Người dùng đi qua Cloudflare Tunnel vào thinkalgo-lms (học viên ở /learn, 27 màn hình quản lý ở /manage, cẩm nang /guide) hoặc thinkalgo-nexus (Control Plane & IAM). Cả hai dùng chung Keycloak SSO (tách quyền platform-admin và 5 vai trò LMS) và hệ token/component của @thinkalgo/ui.',
      comm: 'Người mới → thinkcode.vn (GitHub Pages) · Người dùng → Cloudflare Tunnel (HTTPS) → thinkalgo-lms (/learn, /manage) / thinkalgo-nexus ↔ Keycloak (OIDC) · @thinkalgo/ui cung cấp token & component'
    },
    judge: {
      badge: 'CHẤM BÀI',
      title: 'Chấm code sandbox cô lập qua Coordinator & SSE',
      body: 'Học viên nộp code C++17/C++20/Python 3 trên LMS. lms-judge-bridge đẩy job chấm vào NATS JOBS và phục vụ bộ test qua mạng cô lập thinkalgo-judge; Coordinator kiểm hợp đồng judge.submission.evaluate@1 rồi giao tới Judge Worker còn slot. Worker gọi judge-sandbox (không mạng, giao tiếp Unix socket) chấm bài và đẩy verdict real-time về LMS qua SSE.',
      comm: 'thinkalgo-lms + lms-judge-bridge → NATS JOBS (6-account ACL) → thinkalgo-coordinator → dispatch → Judge Workers + judge-sandbox (network_mode: none) → RESULTS → SSE về LMS'
    },
    jobs: {
      badge: 'TẠO HỌC LIỆU',
      title: 'Labs dùng chung lớp điều phối với chấm bài',
      body: 'thinkalgo-labs ghi lượt chạy kèm outbox vào DB (cho phép chọn chờ duyệt hay tự động duyệt từng bước ngay lúc nhập) rồi bridge đẩy vào NATS JOBS. Coordinator chọn Labs Worker còn slot và push qua dispatch.<pool>.<id>. Worker xuất gói bài Package v2, video hoặc ảnh, trả kết quả về inbox của Labs và tải file lớn lên R2.',
      comm: 'thinkalgo-labs (outbox) → NATS JOBS → thinkalgo-coordinator → dispatch → Labs Workers → RESULTS → labs inbox · Package v2 & video → R2'
    }
  };

  const REPO_INFO = {
    landing: {
      badge: 'REPO · THINKALGO-LANDING',
      title: 'thinkalgo-landing — Trang giới thiệu (thinkcode.vn)',
      body: 'Mặt tiền của trung tâm cho phụ huynh và học viên mới: các hành trình học, một buổi học mẫu, lộ trình, đăng ký học thử và kênh Zalo. Trang tĩnh HTML/CSS/JS theo bộ nhận diện ThinkAlgo, không cần build.',
      comm: 'Giao tiếp: người dùng → GitHub Pages (thinkcode.vn) · form đăng ký gửi POST JSON tới webhook · nằm ngoài stack của thinkalgo-station'
    },
    lms: {
      badge: 'REPO · THINKALGO-LMS',
      title: 'thinkalgo-lms — Học tập, quản lý /manage & máy chấm (lms.thinkcode.vn)',
      body: 'Ứng dụng lõi của trung tâm: khu học viên (/learn, đề bài, contest, học phí, chứng chỉ), khu quản lý 27 màn hình (/manage) truy vấn thẳng DB với 5 vai trò giáo viên/nhân sự, cẩm nang /guide và /brand-guideline v5.0. Kèm lms-judge-bridge + judge-sandbox chấm C++17/C++20/Python 3 trả verdict real-time qua SSE.',
      comm: 'Giao tiếp: Cloudflare Tunnel → thinkalgo-lms ↔ Keycloak (client thinkalgo-site) · lms-judge-bridge ↔ NATS JOBS/RESULTS · Judge Workers + sandbox cô lập · GET /api/internal/lms/v1/metrics (HMAC) cho Nexus'
    },
    labs: {
      badge: 'REPO · THINKALGO-LABS',
      title: 'thinkalgo-labs — Xưởng tạo học liệu bằng agent (labs.thinkcode.vn)',
      body: 'Chạy workflow agent (Claude Agent SDK, FFmpeg, Chromium) để soạn đề, gói bài Package v2 (import trực tiếp sang OJ), ảnh lời giải, video bài giảng và bài truyền thông. Hỗ trợ chọn chế độ chờ duyệt hay tự động duyệt từng bước ngay lúc tạo lượt chạy.',
      comm: 'Giao tiếp: Labs web + bridge (outbox/inbox) ↔ NATS (JOBS / RESULTS) · Labs Workers nhận dispatch từ Coordinator, heartbeat tới NATS & Nexus, tải file lên R2'
    },
    nexus: {
      badge: 'REPO · THINKALGO-NEXUS',
      title: 'thinkalgo-nexus — Control Plane & IAM (admin.thinkcode.vn)',
      body: 'Trang quản trị nền tảng cho platform-admin: quản lý pool, cấp token đăng ký worker, duyệt hợp đồng job (type@version), phát snapshot cho Coordinator, quản lý vai trò đồng thời 2 client Keycloak (admin + site), theo dõi Labs và xem Metric Overview chỉ đọc của LMS (redirect 307 link cũ sang /manage).',
      comm: 'Giao tiếp: Keycloak IAM (2 client) · worker enroll & heartbeat → thinkalgo-nexus → registry snapshot cho thinkalgo-coordinator · HMAC metrics từ thinkalgo-lms'
    },
    coordinator: {
      badge: 'REPO · THINKALGO-COORDINATOR',
      title: 'thinkalgo-coordinator — Lớp điều phối job viết bằng Go',
      body: 'Dịch vụ mỏng đứng giữa NATS JetStream (phân quyền 6 account, tách stream judge) và các pool worker, dùng chung cho chấm bài và tạo học liệu. Kiểm hợp đồng job, chọn worker còn slot, push dispatch, hỗ trợ drain worker, giữ lease/fence trong PostgreSQL và phơi internal admin API có token.',
      comm: 'Giao tiếp: kéo registry từ thinkalgo-nexus · nhận JOBS & đẩy RESULTS qua NATS · dispatch.<pool>.<id> tới Judge Workers và Labs Workers · attempt/lease tại PostgreSQL'
    },
    ui: {
      badge: 'REPO · THINKALGO-UI',
      title: 'thinkalgo-ui — Thư viện @thinkalgo/ui (v0.1.3)',
      body: 'Bộ token màu/cỡ, 12+ component trình bày mặc định Server Component và 3 khung layout (AppShell, PageContainer, PageHeader) dùng chung cho LMS, Admin và bản CSS token cho trang đăng nhập Keycloak. Không dependency ngoài React, không import next/*, có guard test chặn màu cứng và client boundary thừa.',
      comm: 'Phân phối: đóng gói .tgz cài trực tiếp vào vendor/ của thinkalgo-lms và thinkalgo-nexus; xuất tokens.css/components.css cho theme Keycloak trong thinkalgo-station'
    },
    station: {
      badge: 'REPO · THINKALGO-STATION',
      title: 'thinkalgo-station — Hạ tầng tự vận hành & Runbook',
      body: 'Đóng gói core stack bằng Docker Compose (13+ container production) với mạng cô lập thinkalgo-judge, PostgreSQL 18.7, Keycloak 26.8.2 (theme Auth đồng bộ token @thinkalgo/ui), NATS JetStream 6-account ACL và Cloudflare Tunnel chặn các đường dẫn nội bộ ngoài biên. Không chứa secret.',
      comm: 'Giao tiếp: cung cấp Cloudflare Tunnel (chặn /api/internal và /api/worker-registry ngoài biên), Keycloak SSO, NATS JetStream và PostgreSQL tách DB/role'
    }
  };

  const REPO_PEERS = {
    landing: ['users'],
    lms: ['users', 'tunnel', 'keycloak', 'postgres', 'nats', 'coordinator', 'judges', 'r2', 'ui'],
    labs: ['tunnel', 'nats', 'coordinator', 'nexus', 'postgres', 'r2'],
    nexus: ['tunnel', 'keycloak', 'coordinator', 'workers', 'judges', 'postgres', 'ui'],
    coordinator: ['nexus', 'nats', 'workers', 'judges', 'postgres'],
    ui: ['lms', 'nexus', 'keycloak'],
    station: ['users', 'lms', 'labs', 'nexus', 'coordinator', 'workers', 'judges', 'ui']
  };

  let activeFlow = 'all';
  let activeRepo = null;
  let isPlaying = !reduceMotion.matches;
  let rafId = null;
  let lastTs = 0;

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const packetState = [];

  function parseList(str) {
    return (str || '').trim().split(/\s+/).filter(Boolean);
  }

  function updateInspector() {
    const info = activeRepo ? REPO_INFO[activeRepo] : FLOW_INFO[activeFlow];
    if (!info) return;
    inspectorBadge.textContent = info.badge;
    inspectorTitle.textContent = info.title;
    inspectorBody.textContent = info.body;
    inspectorComm.textContent = info.comm || '';
    resetBtn.hidden = !activeRepo && activeFlow === 'all';
  }

  function rebuildPackets() {
    packetsLayer.innerHTML = '';
    packetState.length = 0;

    for (const edge of svgEdges) {
      if (!edge.classList.contains('is-active')) continue;
      const len = edge.getTotalLength();
      if (!len || len < 10) continue;

      const count = Number(edge.dataset.packets || 1);
      const speed = Number(edge.dataset.speed || 0.65);
      const pxPerSec = 58 * speed;

      for (let i = 0; i < count; i++) {
        const rect = document.createElementNS(SVG_NS, 'rect');
        rect.setAttribute('width', '9');
        rect.setAttribute('height', '9');
        rect.setAttribute('rx', '1.5');
        rect.setAttribute('class', 'svg-packet');
        packetsLayer.appendChild(rect);

        packetState.push({
          edge,
          el: rect,
          len,
          pxPerSec,
          offset: (len / count) * i + ((packetState.length * 19) % Math.max(12, len * 0.5))
        });
      }
    }

    renderPackets(0);
  }

  function renderPackets(dtSec) {
    for (const p of packetState) {
      p.offset = (p.offset + p.pxPerSec * dtSec) % p.len;
      const pt = p.edge.getPointAtLength(p.offset);
      p.el.setAttribute('x', (pt.x - 4.5).toFixed(1));
      p.el.setAttribute('y', (pt.y - 4.5).toFixed(1));
    }
  }

  function applyVisualState() {
    const labelMap = new Map();
    for (const lbl of svgLabels) {
      labelMap.set(lbl.dataset.for, lbl);
    }

    for (const tab of tabs) {
      const selected = !activeRepo && tab.dataset.flow === activeFlow;
      tab.setAttribute('aria-selected', String(selected));
    }

    for (const pill of repoPills) {
      pill.setAttribute('aria-pressed', String(pill.dataset.repoPill === activeRepo));
    }

    const highlightSpecific = Boolean(activeRepo) || activeFlow !== 'all';
    const peers = activeRepo ? new Set(REPO_PEERS[activeRepo] || []) : null;

    for (const node of svgNodes) {
      const nodeRepo = node.dataset.repo || '';
      const nodeId = node.dataset.node || '';
      const nodeFlows = parseList(node.dataset.flows);

      let matched = true;
      let isPeer = false;
      if (activeRepo) {
        matched = nodeRepo === activeRepo;
        isPeer = !matched && peers.has(nodeId);
      } else if (activeFlow !== 'all') {
        matched = nodeFlows.includes(activeFlow);
      }

      node.classList.toggle('is-selected', Boolean(activeRepo) && nodeRepo === activeRepo);
      node.classList.toggle('is-peer', isPeer);
      node.classList.toggle('is-dimmed', highlightSpecific && !matched && !isPeer);
    }

    for (const edge of svgEdges) {
      const edgeFlows = parseList(edge.dataset.flows);
      const edgeRepos = parseList(edge.dataset.repos);

      let active = true;
      if (activeRepo) {
        active = edgeRepos.includes(activeRepo);
      } else if (activeFlow !== 'all') {
        active = edgeFlows.includes(activeFlow);
      }

      edge.classList.toggle('is-active', active);
      edge.classList.toggle('is-highlighted', highlightSpecific && active);
      edge.classList.toggle('is-dimmed', highlightSpecific && !active);
      edge.setAttribute(
        'marker-end',
        highlightSpecific && active ? 'url(#ah-gold)' : 'url(#ah-ink)'
      );

      const lbl = labelMap.get(edge.id);
      if (lbl) {
        lbl.classList.toggle('is-highlighted', highlightSpecific && active);
        lbl.classList.toggle('is-dimmed', highlightSpecific && !active);
      }
    }

    updateInspector();
    rebuildPackets();
  }

  function tick(ts) {
    if (!isPlaying) {
      rafId = null;
      return;
    }
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.08, (ts - lastTs) / 1000);
    lastTs = ts;
    renderPackets(dt);
    rafId = window.requestAnimationFrame(tick);
  }

  function syncPlaybackUI() {
    svg.classList.toggle('is-playing', isPlaying);
    packetsLayer.style.display = isPlaying ? '' : 'none';
    playBtn.setAttribute('aria-pressed', String(isPlaying));
    playBtn.textContent = isPlaying ? 'Tạm dừng' : 'Chạy hiệu ứng';
    if (isPlaying && !rafId) {
      lastTs = 0;
      rafId = window.requestAnimationFrame(tick);
    } else if (!isPlaying && rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  /* Event listeners */
  for (const tab of tabs) {
    tab.addEventListener('click', () => {
      activeRepo = null;
      activeFlow = tab.dataset.flow || 'all';
      applyVisualState();
    });
  }

  function selectRepo(repo) {
    activeRepo = activeRepo === repo ? null : repo;
    applyVisualState();
  }

  for (const node of svgNodes) {
    if (node.getAttribute('role') !== 'button') continue;
    const repo = node.dataset.repo;
    if (!repo) continue;

    node.addEventListener('click', () => selectRepo(repo));
    node.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectRepo(repo);
      }
    });
  }

  for (const pill of repoPills) {
    pill.addEventListener('click', () => {
      const repo = pill.dataset.repoPill;
      if (repo) selectRepo(repo);
    });
  }

  resetBtn.addEventListener('click', () => {
    activeRepo = null;
    activeFlow = 'all';
    applyVisualState();
  });

  playBtn.addEventListener('click', () => {
    isPlaying = !isPlaying;
    syncPlaybackUI();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    } else if (isPlaying && !rafId) {
      lastTs = 0;
      rafId = window.requestAnimationFrame(tick);
    }
  });

  /* Init */
  applyVisualState();
  syncPlaybackUI();
})();
