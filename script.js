const CEMENT_COSTS = {
  1: 10.5,
  2: 10.5,
  3: 10.5,
  4: 10.5,
  5: 10.5,
  6: 17.5,
  7: 17.5,
  8: 17.5,
  9: 17.5,
  10: 17.5,
  11: 21,
  12: 21,
  13: 21,
  14: 21,
  15: 21,
  16: 24.5,
  17: 24.5,
  18: 24.5,
  19: 24.5,
  20: 24.5,
  21: 24.5,
  22: 24.5,
  23: 24.5,
  24: 24.5,
  25: 24.5,
  26: 28,
  27: 28,
  28: 28,
  29: 28,
  30: 28,
  31: 30.8,
  32: 30.8,
  33: 30.8,
  34: 30.8,
  35: 30.8,
  36: 36.4,
  37: 36.4,
  38: 36.4,
  39: 36.4,
  40: 36.4
};

const inputs = {
  cementOwned: document.getElementById("cementOwned"),
  currentTowers: document.getElementById("currentTowers"),
  demolishTowers: document.getElementById("demolishTowers"),
  buildTowers: document.getElementById("buildTowers"),
  cementPerMinute: document.getElementById("cementPerMinute")
};

const ui = {
  inputError: document.getElementById("inputError"),
  resultCard: document.getElementById("resultCard"),
  normalResult: document.getElementById("normalResult"),
  unknownResult: document.getElementById("unknownResult"),
  resultStatus: document.getElementById("resultStatus"),
  resultPrefix: document.getElementById("resultPrefix"),
  resultAmount: document.getElementById("resultAmount"),
  resultSuffix: document.getElementById("resultSuffix"),
  timeResult: document.getElementById("timeResult"),
  rateText: document.getElementById("rateText"),
  timeText: document.getElementById("timeText"),
  minuteText: document.getElementById("minuteText"),
  summaryCard: document.getElementById("summaryCard"),
  flowCurrent: document.getElementById("flowCurrent"),
  flowDemolish: document.getElementById("flowDemolish"),
  flowAfterDemolish: document.getElementById("flowAfterDemolish"),
  flowBuild: document.getElementById("flowBuild"),
  flowFinal: document.getElementById("flowFinal"),
  costSummary: document.getElementById("costSummary"),
  summaryOwned: document.getElementById("summaryOwned"),
  summaryBuildCost: document.getElementById("summaryBuildCost"),
  summaryRefund: document.getElementById("summaryRefund"),
  summaryBalanceLabel: document.getElementById("summaryBalanceLabel"),
  summaryBalance: document.getElementById("summaryBalance"),
  detailsPanel: document.getElementById("detailsPanel"),
  buildBreakdown: document.getElementById("buildBreakdown"),
  buildBreakdownTotal: document.getElementById("buildBreakdownTotal"),
  refundBreakdown: document.getElementById("refundBreakdown"),
  refundBreakdownTotal: document.getElementById("refundBreakdownTotal")
};

Object.values(inputs).forEach((input) => {
  input.addEventListener("input", calculate);
});

function readNumber(input) {
  const value = Number(input.value);
  return Number.isFinite(value) ? value : null;
}

function readInteger(input) {
  const value = readNumber(input);
  return value !== null && Number.isInteger(value) ? value : null;
}

function formatK(value) {
  const safeValue = Math.abs(value) < 0.0000001 ? 0 : value;
  return `${safeValue.toLocaleString("ja-JP", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2
  })}k`;
}

function formatRate(value) {
  return value.toLocaleString("ja-JP", {
    maximumFractionDigits: 2
  });
}

function formatDuration(totalMinutes) {
  const minutes = Math.max(0, Math.ceil(totalMinutes));
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;

  const parts = [];
  if (days > 0) parts.push(`${days}日`);
  if (hours > 0) parts.push(`${hours}時間`);
  if (mins > 0 || parts.length === 0) parts.push(`${mins}分`);

  return parts.join("");
}

function towerCost(towerNumber) {
  return CEMENT_COSTS[towerNumber] ?? null;
}

function sumTowerCosts(startTower, endTower) {
  if (startTower > endTower) {
    return { total: 0, rows: [], unknown: false };
  }

  let total = 0;
  const rows = [];

  for (let tower = startTower; tower <= endTower; tower += 1) {
    const cost = towerCost(tower);

    if (cost === null) {
      return { total: null, rows, unknown: true };
    }

    total += cost;
    rows.push({ tower, cost });
  }

  return { total, rows, unknown: false };
}

function showInputError(message) {
  ui.inputError.textContent = message;
  ui.inputError.hidden = false;
  ui.resultCard.hidden = true;
  ui.summaryCard.hidden = true;
}

function clearInputError() {
  ui.inputError.hidden = true;
  ui.inputError.textContent = "";
  ui.resultCard.hidden = false;
  ui.summaryCard.hidden = false;
}

function renderBreakdown(container, rows, type) {
  container.innerHTML = "";

  if (rows.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-breakdown";
    empty.textContent = type === "build"
      ? "建設予定はありません。"
      : "解体予定はありません。";
    container.appendChild(empty);
    return;
  }

  rows.forEach(({ tower, cost }) => {
    const row = document.createElement("div");
    row.className = "breakdown-row";

    const label = document.createElement("span");
    const value = document.createElement("strong");

    if (type === "build") {
      label.textContent = `${tower}基目`;
      value.textContent = formatK(cost);
    } else {
      label.textContent = `${tower}基目`;
      value.textContent = formatK(cost / 2);
    }

    row.append(label, value);
    container.appendChild(row);
  });
}

function renderUnknown() {
  ui.resultCard.className = "card result-card status-unknown";
  ui.normalResult.hidden = true;
  ui.unknownResult.hidden = false;
  ui.costSummary.hidden = true;
  ui.detailsPanel.hidden = true;
}

function renderKnown({
  owned,
  rate,
  buildCost,
  refund,
  balance,
  buildRows,
  refundRows
}) {
  const isShortage = balance < 0;
  const amount = Math.abs(balance);

  ui.normalResult.hidden = false;
  ui.unknownResult.hidden = true;
  ui.costSummary.hidden = false;
  ui.detailsPanel.hidden = false;

  ui.summaryOwned.textContent = formatK(owned);
  ui.summaryBuildCost.textContent = formatK(buildCost);
  ui.summaryRefund.textContent = formatK(refund);

  renderBreakdown(ui.buildBreakdown, buildRows, "build");
  renderBreakdown(ui.refundBreakdown, refundRows, "refund");
  ui.buildBreakdownTotal.textContent = formatK(buildCost);
  ui.refundBreakdownTotal.textContent = formatK(refund);

  if (isShortage) {
    ui.resultCard.className = "card result-card status-warning";
    ui.resultStatus.textContent = "セメントが不足しています";
    ui.resultPrefix.textContent = "あと";
    ui.resultAmount.textContent = formatK(amount);
    ui.resultSuffix.textContent = "セメントが必要です";
    ui.summaryBalanceLabel.textContent = "不足";
    ui.summaryBalance.textContent = formatK(amount);

    if (rate > 0) {
      const requiredMinutes = Math.ceil((amount * 1000) / rate);
      ui.timeResult.hidden = false;
      ui.rateText.textContent = `${formatRate(rate)} /分`;
      ui.timeText.textContent = formatDuration(requiredMinutes);
      ui.minuteText.textContent = `合計 ${requiredMinutes.toLocaleString("ja-JP")}分`;
    } else {
      ui.timeResult.hidden = false;
      ui.rateText.textContent = "セメント獲得量が0 /分のため";
      ui.timeText.textContent = "必要時間を計算できません";
      ui.minuteText.textContent = "";
    }
  } else {
    ui.resultCard.className = "card result-card status-success";
    ui.resultStatus.textContent = "セメントは足りています！";
    ui.resultPrefix.textContent = "";
    ui.resultAmount.textContent = formatK(amount);
    ui.resultSuffix.textContent = "余ります";
    ui.timeResult.hidden = true;
    ui.summaryBalanceLabel.textContent = "余り";
    ui.summaryBalance.textContent = formatK(amount);
  }
}

function calculate() {
  const owned = readNumber(inputs.cementOwned);
  const current = readInteger(inputs.currentTowers);
  const demolish = readInteger(inputs.demolishTowers);
  const build = readInteger(inputs.buildTowers);
  const rate = readNumber(inputs.cementPerMinute);

  if ([owned, current, demolish, build, rate].some((value) => value === null)) {
    showInputError("数値を正しく入力してください。見張り台数は整数で入力してください。");
    return;
  }

  if (owned < 0 || current < 0 || demolish < 0 || build < 0 || rate < 0) {
    showInputError("マイナスの数値は入力できません。");
    return;
  }

  if (demolish > current) {
    showInputError("解体する見張り台数は、現在の見張り台数以下にしてください。");
    return;
  }

  clearInputError();

  const afterDemolish = current - demolish;
  const finalTowers = afterDemolish + build;

  ui.flowCurrent.textContent = `${current}基`;
  ui.flowDemolish.textContent = `${demolish}基`;
  ui.flowAfterDemolish.textContent = `${afterDemolish}基`;
  ui.flowBuild.textContent = `${build}基`;
  ui.flowFinal.textContent = `${finalTowers}基`;

  const buildStart = afterDemolish + 1;
  const buildEnd = finalTowers;
  const refundStart = afterDemolish + 1;
  const refundEnd = current;

  const buildData = sumTowerCosts(buildStart, buildEnd);
  const refundData = sumTowerCosts(refundStart, refundEnd);

  if (buildData.unknown || refundData.unknown) {
    renderUnknown();
    return;
  }

  const buildCost = buildData.total;
  const refund = refundData.total / 2;

  // Excel B10と同じ考え方:
  // 建設費 - 現在所持数 - 解体返還分
  // マイナスなら足りており、絶対値が余剰量。
  const shortage = buildCost - owned - refund;
  const balance = -shortage;

  renderKnown({
    owned,
    rate,
    buildCost,
    refund,
    balance,
    buildRows: buildData.rows,
    refundRows: refundData.rows
  });
}

calculate();
