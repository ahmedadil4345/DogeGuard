// =========================================================
// 1. PASTE YOUR DEPLOYED DOGEGUARD CONTRACT ADDRESS HERE
// =========================================================
const CONTRACT_ADDRESS = "0xE4FEb2d74362717B472C8da7797303de5f6864a6"; // BNB Testnet DogeGuard

// BNB Testnet = "0x61" (97) | BNB Mainnet = "0x38" (56)
const TARGET_CHAIN_HEX = "0x61";
const MAX_WALLET_CAP = 20000000;

const ABI = [
  "function MAX_SUPPLY() view returns (uint256)",
  "function MAX_WALLET() view returns (uint256)",
  "function owner() view returns (address)",
  "function balanceOf(address) view returns (uint256)",
  "function transfer(address to, uint256 amount) returns (bool)"
];

const WHITEPAPER_SECTIONS = [
  {
    title: "01. Problem & Solution",
    body: "Whale dumps and rug pulls hurt small holders when one wallet holds too much and sells at once. DogeGuard stops this in code: no normal wallet can hold more than 2% (20,000,000 $DGUARD). Fixed 1,000,000,000 supply, no mint function, 0% tax, 0% founder allocation. Full details are in whitepaper.html / dogeguard-whitepaper.pdf."
  },
  {
    title: "02. Tokenomics & Anti-Whale Math",
    body: "75% DEX liquidity (750,000,000), 15% community & rewards (150,000,000), 10% ecosystem & growth (100,000,000), 0% founder. Every transfer routes through _update(), enforcing receiver balance + value <= 20,000,000 for non-exempt wallets. Exactly 20,000,000 is allowed; above it reverts."
  },
  {
    title: "03. Contract, Security & Trust",
    body: "Solidity contract on BNB Smart Chain. Balances, allowances and exemptions use mapping (hash map) storage. Only the owner can exempt pool/allocation wallets with setExempt(). After liquidity is seeded and LP tokens are locked, renounceOwnership() sets owner to the zero address forever. Cap is per wallet, not per person."
  },
  {
    title: "04. Status, Roadmap & Risks",
    body: "Deployed and tested on BNB Testnet: 0xE4FEb2d74362717B472C8da7797303de5f6864a6 (chain 97). Five tests passed. Mainnet is NOT deployed yet. Next: fresh Mainnet deploy, BscScan verification, PancakeSwap liquidity, LP lock, allocations, website update, renounce last. Meme coin value can go to zero; this is not financial advice."
  }
];

const CODE_SNIPPETS = [
  {
    code: `uint256 public constant MAX_SUPPLY = 1_000_000_000 * 1e18;
uint256 public constant MAX_WALLET = 20_000_000 * 1e18; // 2% of supply

constructor() {
    _owner = msg.sender;
    isExemptFromMaxWallet[msg.sender] = true;
    _update(address(0), msg.sender, MAX_SUPPLY);
}`,
    explain:
      "<strong>How it works:</strong> Total supply is hardcoded to 1,000,000,000 tokens with 18 decimals and minted once to the deployer. There is no public or owner <code>mint()</code> function to inflate supply later."
  },
  {
    code: `function _update(address from, address to, uint256 value) internal {
    if (from != to && !isExemptFromMaxWallet[to]) {
        uint256 resulting = _balances[to] + value;
        if (resulting > MAX_WALLET) {
            revert ExceedsMaxWallet(to, resulting);
        }
    }
    // ... then subtract from sender, add to receiver, emit Transfer
}`,
    explain:
      "<strong>How it works:</strong> Every transfer and mint runs through <code>_update()</code>. Unless the recipient is exempted (such as a liquidity pool), any transfer that pushes their balance above 20,000,000 $DGUARD reverts on-chain."
  },
  {
    code: `function setExempt(address account, bool exempt) external onlyOwner {
    isExemptFromMaxWallet[account] = exempt;
}
// Then renounceOwnership() sets _owner = address(0) forever`,
    explain:
      "<strong>How it works:</strong> Liquidity pair addresses can be marked exempt before seeding liquidity, and once complete, calling <code>renounceOwnership()</code> sets <code>owner()</code> to <code>0x000...000</code> permanently."
  }
];

let provider, signer, contract, userAddress;
const completedQuests = new Set();

window.addEventListener("DOMContentLoaded", () => {
  initParticleCanvas();
  initKineticEffects();
  initScrollProgress();

  const shortAddr =
    CONTRACT_ADDRESS.startsWith("0x") && CONTRACT_ADDRESS.length === 42
      ? `${CONTRACT_ADDRESS.slice(0, 8)}...${CONTRACT_ADDRESS.slice(-6)}`
      : CONTRACT_ADDRESS;

  const contractDisplayEl = document.getElementById("contractDisplay");
  if (contractDisplayEl) contractDisplayEl.innerText = shortAddr;

  if (CONTRACT_ADDRESS.startsWith("0x") && CONTRACT_ADDRESS.length === 42) {
    const explorerBase =
      TARGET_CHAIN_HEX === "0x38"
        ? "https://bscscan.com/address/"
        : "https://testnet.bscscan.com/address/";
    const explorerLinkEl = document.getElementById("explorerLink");
    if (explorerLinkEl) explorerLinkEl.href = explorerBase + CONTRACT_ADDRESS;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) entry.target.classList.add("visible");
      });
    },
    { threshold: 0.08 }
  );

  document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
});

function initScrollProgress() {
  const bar = document.getElementById("scrollProgress");
  window.addEventListener("scroll", () => {
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? (window.scrollY / docHeight) * 100 : 0;
    bar.style.width = `${Math.min(100, Math.max(0, pct))}%`;
  });
}

function initParticleCanvas() {
  const canvas = document.getElementById("particleCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  let w = (canvas.width = window.innerWidth);
  let h = (canvas.height = window.innerHeight);

  const mouse = { x: -9999, y: -9999 };
  window.addEventListener("mousemove", (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });
  window.addEventListener("resize", () => {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  });

  const count = Math.min(65, Math.floor((w * h) / 22000));
  const nodes = Array.from({ length: count }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    vx: (Math.random() - 0.5) * 0.45,
    vy: (Math.random() - 0.5) * 0.45,
    r: Math.random() * 1.8 + 1
  }));

  function draw() {
    ctx.clearRect(0, 0, w, h);

    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      a.x += a.vx;
      a.y += a.vy;
      if (a.x < 0 || a.x > w) a.vx *= -1;
      if (a.y < 0 || a.y > h) a.vy *= -1;

      ctx.beginPath();
      ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(200, 255, 0, 0.55)";
      ctx.fill();

      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist < 135) {
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = `rgba(200, 255, 0, ${(1 - dist / 135) * 0.14})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      const mDist = Math.hypot(a.x - mouse.x, a.y - mouse.y);
      if (mDist < 170) {
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(mouse.x, mouse.y);
        ctx.strokeStyle = `rgba(16, 185, 129, ${(1 - mDist / 170) * 0.32})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }

    requestAnimationFrame(draw);
  }
  draw();
}

function initKineticEffects() {
  document.querySelectorAll(".spotlight-card").forEach((card) => {
    card.addEventListener("mousemove", (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      card.style.setProperty("--my", `${e.clientY - rect.top}px`);
    });
  });

  document.querySelectorAll(".tilt-card").forEach((card) => {
    card.addEventListener("mousemove", (e) => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(900px) rotateY(${x * 7}deg) rotateX(${-y * 7}deg) translateY(-3px)`;
    });
    card.addEventListener("mouseleave", () => {
      card.style.transform = "";
    });
  });

  document.querySelectorAll(".magnetic").forEach((btn) => {
    btn.addEventListener("mousemove", (e) => {
      const rect = btn.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.18;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.18;
      btn.style.transform = `translate(${dx}px, ${dy}px)`;
    });
    btn.addEventListener("mouseleave", () => {
      btn.style.transform = "";
    });
  });
}

function copyTextSafe(text) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).catch(() => {});
  }
}

function showWalletNotice(message) {
  const box = document.getElementById("walletNotice");
  box.innerHTML = `<div class="wallet-notice-inner"><span>${message}</span><button class="chip-acid" onclick="hideWalletNotice()">DISMISS</button></div>`;
  box.classList.add("show");
}

function hideWalletNotice() {
  document.getElementById("walletNotice").classList.remove("show");
}

function switchWhitepaperTab(idx, btn) {
  btn.parentElement.querySelectorAll(".lp-tab").forEach((t) => t.classList.remove("active"));
  btn.classList.add("active");
  const item = WHITEPAPER_SECTIONS[idx];
  document.getElementById("whitepaperContent").innerHTML = `<h3>${item.title}</h3><p>${item.body}</p>`;
}

function switchCodeTab(idx, btn) {
  btn.parentElement.querySelectorAll(".lp-tab").forEach((t) => t.classList.remove("active"));
  btn.classList.add("active");
  const item = CODE_SNIPPETS[idx];
  document.getElementById("codeDisplay").textContent = item.code;
  document.getElementById("codeExplain").innerHTML = item.explain;
}

function copyActiveSnippet() {
  const text = document.getElementById("codeDisplay").textContent;
  copyTextSafe(text);
  const label = document.getElementById("copySnippetLabel");
  label.innerText = "COPIED!";
  setTimeout(() => {
    label.innerText = "COPY SNIPPET";
  }, 1800);
}

function filterMemes(category, btn) {
  btn.parentElement.querySelectorAll(".lp-tab").forEach((t) => t.classList.remove("active"));
  btn.classList.add("active");
  document.querySelectorAll(".meme-card").forEach((card) => {
    const match = category === "all" || card.dataset.cat === category;
    card.classList.toggle("hidden-meme", !match);
  });
}

function updateMemePreview() {
  const headline = document.getElementById("memeHeadlineInput").value.trim();
  const sub = document.getElementById("memeSubInput").value.trim();
  document.getElementById("previewHeadline").innerText =
    headline ? `"${headline.toUpperCase()}"` : '"WHALES TRIED TO DUMP, DOGEGUARD STOOD FIRM"';
  document.getElementById("previewSub").innerText =
    sub || "2.00% Max Wallet • Verified On-Chain";
}

function completeQuest(num) {
  completedQuests.add(num);
  document.getElementById(`quest${num}Card`).classList.add("completed-quest");
  const score = document.getElementById("questScore");
  score.innerText = `${completedQuests.size} / 3 COMPLETED`;
  score.style.color = "#c8ff00";
}

function copyPartnerLink() {
  const input = document.getElementById("partnerLinkInput");
  copyTextSafe(input.value);
  showWalletNotice("Partner link copied: " + input.value);
}

function copyContract() {
  copyTextSafe(CONTRACT_ADDRESS);
  const label = document.getElementById("copyText");
  label.innerText = "COPIED!";
  setTimeout(() => {
    label.innerText = "COPY CONTRACT";
  }, 2000);
}

function setDemoAmount(val) {
  document.getElementById("amount").value = val;
}

function presetCalc(val) {
  document.getElementById("calcInput").value = val;
  checkWhaleCalc();
}

function checkWhaleCalc() {
  const val = Number(document.getElementById("calcInput").value);
  const badge = document.getElementById("calcResult");

  if (!val || val <= 0) {
    badge.innerText = "AWAITING INPUT";
    badge.style.background = "rgba(255, 255, 255, 0.05)";
    badge.style.color = "#94a3b8";
    return;
  }

  const pct = ((val / 1000000000) * 100).toFixed(4);
  if (val <= MAX_WALLET_CAP) {
    badge.innerText = `PASS // ${pct}% <= 2.00% CAP`;
    badge.style.background = "rgba(200, 255, 0, 0.14)";
    badge.style.color = "#c8ff00";
  } else {
    badge.innerText = `BLOCKED // ${pct}% > 20,000,000`;
    badge.style.background = "rgba(239, 68, 68, 0.16)";
    badge.style.color = "#ef4444";
  }
}

async function connectWallet() {
  if (!window.ethereum) {
    showWalletNotice(
      "MetaMask browser extension was not detected in this window. Open this Live Server URL in a browser profile where MetaMask is installed to connect."
    );
    return;
  }

  hideWalletNotice();

  try {
    await window.ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: TARGET_CHAIN_HEX }]
    });
  } catch (switchErr) {
    if (switchErr.code === 4902) {
      await window.ethereum.request({
        method: "wallet_addEthereumChain",
        params: [
          {
            chainId: TARGET_CHAIN_HEX,
            chainName: "BNB Smart Chain Testnet",
            nativeCurrency: { name: "tBNB", symbol: "tBNB", decimals: 18 },
            rpcUrls: ["https://data-seed-prebsc-1-s1.binance.org:8545"],
            blockExplorerUrls: ["https://testnet.bscscan.com"]
          }
        ]
      });
    }
  }

  if (typeof ethers === "undefined") {
    showWalletNotice("Ethers.js library did not load. Check internet, then refresh page.");
    return;
  }
  try {
  provider = new ethers.BrowserProvider(window.ethereum);
  signer = await provider.getSigner();
  userAddress = await signer.getAddress();
  contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);

  document.getElementById("connectBtn").innerHTML =
    `<span class="pulse-dot"></span> ${userAddress.slice(0, 6)}...${userAddress.slice(-4)}`;
  document.getElementById("partnerLinkInput").value =
    `https://dogeguard.app/?ref=${userAddress.slice(0, 10)}`;

  const badge = document.getElementById("networkBadge");
  badge.innerText = TARGET_CHAIN_HEX === "0x38" ? "CONNECTED // BNB MAINNET" : "CONNECTED // BNB TESTNET";
  badge.style.color = "#c8ff00";

  const sendBtn = document.getElementById("sendBtn");
  sendBtn.disabled = false;
  sendBtn.innerText = "EXECUTE $DGUARD TRANSFER";

  await loadContractData();
  } catch (err) {
    console.error("Wallet connection error:", err);
    showWalletNotice("Wallet connection failed or was cancelled. Try Connect Wallet again.");
  }
}

async function loadContractData() {
  try {
    const [maxSupply, maxWallet, ownerAddr, balance] = await Promise.all([
      contract.MAX_SUPPLY(),
      contract.MAX_WALLET(),
      contract.owner(),
      contract.balanceOf(userAddress)
    ]);

    document.getElementById("maxSupply").innerText =
      Number(ethers.formatUnits(maxSupply, 18)).toLocaleString();
    document.getElementById("maxWallet").innerText =
      Number(ethers.formatUnits(maxWallet, 18)).toLocaleString();
    document.getElementById("userBalance").innerText =
      Number(ethers.formatUnits(balance, 18)).toLocaleString() + " DGUARD";

    const ownerEl = document.getElementById("ownerStatus");
    if (ownerAddr === ethers.ZeroAddress) {
      ownerEl.innerText = "RENOUNCED";
      ownerEl.className = "acid-inline";
    } else {
      ownerEl.innerText = `${ownerAddr.slice(0, 6)}...${ownerAddr.slice(-4)}`;
      ownerEl.className = "amber-inline";
    }
  } catch (err) {
    console.error("Error loading contract data:", err);
  }
}

async function sendTokens() {
  if (!contract) {
    const statusBox0 = document.getElementById("txStatus");
    statusBox0.className = "status-box status-err";
    statusBox0.innerText = "ERROR // Connect MetaMask first.";
    return;
  }
  const to = document.getElementById("toAddress").value.trim();
  const amount = document.getElementById("amount").value;
  const statusBox = document.getElementById("txStatus");

  if (!ethers.isAddress(to) || !amount || Number(amount) <= 0) {
    statusBox.className = "status-box status-err";
    statusBox.innerText = "ERROR // Enter a valid recipient address and positive amount.";
    return;
  }

  try {
    statusBox.className = "status-box status-ok";
    statusBox.innerText = "PENDING // Confirm transaction in MetaMask...";

    const parsedAmount = ethers.parseUnits(amount.toString(), 18);
    const tx = await contract.transfer(to, parsedAmount);
    statusBox.innerText = "BROADCASTED // Waiting for BNB Testnet confirmation...";
    await tx.wait();

    statusBox.innerText = `CONFIRMED // Hash: ${tx.hash.slice(0, 14)}...`;
    await loadContractData();
  } catch (err) {
    statusBox.className = "status-box status-err";
    const reason = err.reason || err.shortMessage || err.message;
    statusBox.innerText = `REVERTED BY CONTRACT // ${reason}`;
  }
}
// =========================================================
// AI GUARD ASSISTANT — smart assistant trained on whitepaper facts
// Works fully on this website. No API key, no backend needed.
// =========================================================
const AI_MEME_CAPTIONS = [
  "WHALES TRIED TO DUMP. DOGEGUARD SAID: CAP SAYS NO.",
  "2% MAX WALLET. 100% GUARD ENERGY.",
  "NO SECRET MINT. NO HONEYPOT TRAP. JUST CODE.",
  "SHIBA ON PATROL. WHALE ON LIMIT.",
  "25M BUY? SORRY BRO, 20M IS THE LAW HERE."
];
let aiMemeIndex = 0;

function toggleAiGuard(event) {
  if (event) event.preventDefault();
  const panel = document.getElementById("aiGuardPanel");
  if (!panel) return;
  panel.hidden = !panel.hidden;
  if (!panel.hidden) {
    const input = document.getElementById("aiGuardInput");
    if (input && window.innerWidth > 640) input.focus();
    scrollAiGuardToBottom();
  }
}

function scrollAiGuardToBottom() {
  const box = document.getElementById("aiGuardMessages");
  if (box) box.scrollTop = box.scrollHeight;
}

function addAiGuardMessage(text, who) {
  const box = document.getElementById("aiGuardMessages");
  if (!box) return;
  const div = document.createElement("div");
  div.className = "ai-msg " + (who === "user" ? "ai-msg-user" : "ai-msg-bot");
  div.textContent = text;
  box.appendChild(div);
  scrollAiGuardToBottom();
}

function askAiGuard(question) {
  const input = document.getElementById("aiGuardInput");
  if (input) input.value = question;
  sendAiGuard();
}

function sendAiGuard() {
  const input = document.getElementById("aiGuardInput");
  if (!input) return;
  const question = input.value.trim();
  if (!question) return;
  input.value = "";
  addAiGuardMessage(question, "user");
  addAiGuardMessage("AI Guard is checking...", "bot");
  const box = document.getElementById("aiGuardMessages");
  const typing = box ? box.lastElementChild : null;
  setTimeout(() => {
    if (typing) typing.remove();
    addAiGuardMessage(getAiGuardAnswer(question), "bot");
  }, 450);
}

function parseAiAmount(text) {
  const clean = text.toLowerCase().replace(/,/g, "");
  const million = clean.match(/(\d+(?:\.\d+)?)\s*(m|million)\b/);
  if (million) return Math.round(parseFloat(million[1]) * 1000000);
  const billion = clean.match(/(\d+(?:\.\d+)?)\s*(b|billion)\b/);
  if (billion) return Math.round(parseFloat(billion[1]) * 1000000000);
  const plain = clean.match(/\b(\d{4,})\b/);
  return plain ? parseInt(plain[1], 10) : null;
}

function aiRiskAnswer(amount) {
  const pct = ((amount / 1000000000) * 100).toFixed(2);
  if (amount <= 10000000) {
    return `AI RISK SCORE: LOW (${pct}% of supply). ${amount.toLocaleString()} DGUARD is safely under the 20,000,000 cap. Transfer should pass for a normal wallet.`;
  }
  if (amount <= 20000000) {
    return `AI RISK SCORE: MEDIUM (${pct}% of supply). ${amount.toLocaleString()} DGUARD is allowed, but close to the 20,000,000 cap. Check receiver old balance first — old + new must stay at or below 20,000,000.`;
  }
  return `AI RISK SCORE: BLOCKED (${pct}% of supply). ${amount.toLocaleString()} DGUARD is above the 20,000,000 cap. Smart contract will revert this transfer for a normal wallet. This is the anti-whale guard working.`;
}

function getAiGuardAnswer(rawQuestion) {
  const q = rawQuestion.toLowerCase();

  // Contract address checker
  const addressMatch = rawQuestion.match(/0x[a-fA-F0-9]{40}/);
  if (addressMatch) {
    if (addressMatch[0].toLowerCase() === CONTRACT_ADDRESS.toLowerCase()) {
      return "AI CHECK: OFFICIAL. This is the DogeGuard BNB Testnet contract: " + CONTRACT_ADDRESS + ". Mainnet contract is not published yet. Do not trust any other address as Mainnet.";
    }
    return "AI WARNING: This address is NOT the official DogeGuard Testnet contract. Official Testnet is " + CONTRACT_ADDRESS + ". Mainnet is not launched yet, so do not buy from this address.";
  }

  // Amount / risk / hold questions
  const amount = parseAiAmount(q);
  if (amount && (q.includes("risk") || q.includes("hold") || q.includes("buy") || q.includes("transfer") || q.includes("send") || q.includes("cap") || q.includes("check") || q.includes("can i"))) {
    return aiRiskAnswer(amount);
  }

  if (q.includes("meme") || q.includes("caption")) {
    const caption = AI_MEME_CAPTIONS[aiMemeIndex % AI_MEME_CAPTIONS.length];
    aiMemeIndex++;
    return "AI MEME CAPTION: \"" + caption + "\" — ask again for another one.";
  }
  if (q.includes("mainnet") || q.includes("live") || q.includes("launch")) {
    return "DogeGuard is deployed and tested on BNB Testnet (chain 97). Mainnet (chain 56) is NOT launched yet. Next steps: fresh Mainnet deploy, BscScan verification, PancakeSwap liquidity, LP lock, allocations, website update, renounce ownership last.";
  }
  if (q.includes("testnet") || q.includes("contract") || q.includes("address")) {
    return "Official BNB Testnet contract: " + CONTRACT_ADDRESS + " (chain 97). Always verify on BscScan Testnet before trusting any address.";
  }
  if (q.includes("buy") || q.includes("pancake") || q.includes("swap")) {
    return "Buying starts after Mainnet launch only. Then: MetaMask on BNB Smart Chain, verify official contract on BscScan, import DGUARD (18 decimals), swap on PancakeSwap, stay under 20,000,000 per wallet. Do not buy any fake DogeGuard before official Mainnet address is published.";
  }
  if (q.includes("tokenomic") || q.includes("supply") || q.includes("allocation") || q.includes("founder") || q.includes("tax")) {
    return "Tokenomics: fixed supply 1,000,000,000, 18 decimals, 0% tax, 0% founder. Allocation: 75% liquidity (750,000,000), 15% community & rewards (150,000,000), 10% ecosystem & growth (100,000,000). No mint function, supply can never increase.";
  }
  if (q.includes("whale") || q.includes("2%") || q.includes("cap") || q.includes("20")) {
    return "Anti-whale guard: no normal wallet can hold more than 2% = 20,000,000 DGUARD. Every transfer checks receiver old balance + new amount in _update(). Exactly 20,000,000 is allowed. Above it, transaction reverts. Pool/allocation wallets are exempt so liquidity can work.";
  }
  if (q.includes("rug") || q.includes("scam") || q.includes("safe") || q.includes("risk")) {
    return "DogeGuard reduces rug-pull risk with code: fixed supply, no mint, 0% tax, 0% founder, 2% wallet cap, and ownership renounced last at launch. Honest limits: cap is per wallet not per person, exempt reserve wallets are trusted keys until distributed/locked, and meme coin value can go to zero. Not financial advice.";
  }
  if (q.includes("whitepaper") || q.includes("paper") || q.includes("pdf")) {
    return "Whitepaper v1.0 is live on this website. Click READ WHITEPAPER on homepage, or open whitepaper.html. PDF download is also on that page.";
  }
  if (q.includes("team") || q.includes("ismail") || q.includes("areeba") || q.includes("ahmed") || q.includes("university") || q.includes("panel")) {
    return "DogeGuard is a university project by Ismail, Ahmed, and Areeba at NCBA&E, supervised by Dr. Dawood. For panel, remember: Testnet done, Mainnet not launched yet.";
  }
  if (q.includes("oop") || q.includes("dsa") || q.includes("mapping") || q.includes("algorithm")) {
    return "OOP: contract is like a class, deployed contract is an object, private balances give encapsulation, internal _update() gives abstraction. DSA: mapping is a hash map for balances/allowances/exemptions with average O(1) lookup. Main algorithm checks receiver balance before every transfer. Inheritance, sorting, tree and linked list were not used in core contract.";
  }
  if (q.includes("price") || q.includes("profit") || q.includes("moon") || q.includes("invest")) {
    return "AI Guard cannot promise price or profit. DogeGuard is a meme coin and university project. Value can go to zero. Never invest more than you can afford to lose, and always verify the contract address.";
  }
  if (q.includes("wallet") || q.includes("metamask") || q.includes("connect")) {
    return "Click Connect Wallet on homepage. MetaMask will switch to BNB Testnet (chain 97) and show your DGUARD balance from the Testnet contract. Never share your seed phrase with anyone.";
  }
  if (q.includes("hello") || q.includes("salam") || q.includes("hi")) {
    return "Assalam-o-Alaikum. Ask me: What is DogeGuard? Is Mainnet live? Check risk for 25 million. Or paste a contract address and I will check if it is official.";
  }
  if (q.includes("what is") || q.includes("dogeguard") || q.includes("dguard") || q.includes("project")) {
    return "DogeGuard ($DGUARD) is an anti-rugpull meme coin on BNB Smart Chain. Fixed 1,000,000,000 supply, 0% tax, 0% founder, and no normal wallet can hold more than 2% (20,000,000). Rules are enforced in smart contract code, not promises. Testnet is done, Mainnet is next.";
  }
  return "I can answer DogeGuard questions: tokenomics, anti-whale cap, Testnet/Mainnet status, contract check, buying steps, whitepaper, team, OOP/DSA, and risk check for any amount. Try: “Check risk for 15 million”.";
}
