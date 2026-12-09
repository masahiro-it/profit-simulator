(() => {
  'use strict';

  const form = document.getElementById('simulator-form');
  const inputs = {
    unitPrice: document.getElementById('unit-price'),
    unitCost: document.getElementById('unit-cost'),
    otherVariableCost: document.getElementById('other-variable-cost'),
    feeRate: document.getElementById('fee-rate'),
    fixedCost: document.getElementById('fixed-cost'),
    monthlySalesVolume: document.getElementById('monthly-sales-volume'),
  };

  const outputs = {
    breakevenCard: document.getElementById('breakeven-card'),
    breakevenValues: document.getElementById('breakeven-values'),
    breakevenUnits: document.getElementById('breakeven-units'),
    breakevenSales: document.getElementById('breakeven-sales'),
    breakevenWarning: document.getElementById('breakeven-warning'),
    profitCard: document.getElementById('profit-card'),
    profitBadge: document.getElementById('profit-badge'),
    monthlyProfit: document.getElementById('monthly-profit'),
    monthlySales: document.getElementById('monthly-sales'),
    unitGrossProfit: document.getElementById('unit-gross-profit'),
    grossMarginRate: document.getElementById('gross-margin-rate'),
    unitFeeAmount: document.getElementById('unit-fee-amount'),
  };

  const numberFormatter = new Intl.NumberFormat('ja-JP');

  /**
   * 0以上の整数としてパースする（空欄・不正値・マイナスは0）
   */
  function parseNonNegativeInt(rawValue) {
    if (typeof rawValue !== 'string' || rawValue.trim() === '') {
      return 0;
    }
    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed) || parsed < 0) {
      return 0;
    }
    return Math.floor(parsed);
  }

  /**
   * 販売手数料(%)を0〜100の数値としてパースする（空欄・不正値・マイナスは0、100超は100）
   */
  function parseFeeRate(rawValue) {
    if (typeof rawValue !== 'string' || rawValue.trim() === '') {
      return 0;
    }
    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed) || parsed < 0) {
      return 0;
    }
    if (parsed > 100) {
      return 100;
    }
    return parsed;
  }

  /**
   * -0 を 0 に正規化する
   */
  function normalizeZero(value) {
    return value === 0 ? 0 : value;
  }

  /**
   * 浮動小数点誤差を抑えた数値丸め用ヘルパー
   */
  function stabilizeFloat(value) {
    return Number.isFinite(value) ? Number(value.toPrecision(12)) : 0;
  }

  function formatYen(value) {
    const safeValue = Number.isFinite(value) ? normalizeZero(Math.round(value)) : 0;
    return `${numberFormatter.format(safeValue)}円`;
  }

  function formatUnits(value) {
    const safeValue = Number.isFinite(value) ? normalizeZero(Math.round(value)) : 0;
    return `${numberFormatter.format(safeValue)}個`;
  }

  function formatPercent(value) {
    if (!Number.isFinite(value)) {
      return '0.0%';
    }
    const rounded = normalizeZero(Math.round(stabilizeFloat(value * 10)) / 10);
    return `${rounded.toFixed(1)}%`;
  }

  /**
   * 入力値から各種指標を算出する
   */
  function calculateMetrics({
    unitPrice,
    unitCost,
    otherVariableCost,
    feeRate,
    fixedCost,
    monthlySalesVolume,
  }) {
    const unitFeeAmount = Math.round(stabilizeFloat((unitPrice * feeRate) / 100));
    const unitVariableCost = unitCost + otherVariableCost + unitFeeAmount;
    const unitGrossProfit = unitPrice - unitVariableCost;
    const grossMarginRate = unitPrice === 0 ? 0 : (unitGrossProfit / unitPrice) * 100;

    let isBreakevenCalculable = false;
    let breakevenUnits = 0;
    let breakevenSales = 0;

    if (unitGrossProfit > 0) {
      isBreakevenCalculable = true;
      breakevenUnits = fixedCost === 0 ? 0 : Math.ceil(fixedCost / unitGrossProfit);
      breakevenSales = breakevenUnits * unitPrice;
    }

    const monthlySales = unitPrice * monthlySalesVolume;
    const monthlyProfit = unitGrossProfit * monthlySalesVolume - fixedCost;

    return {
      unitFeeAmount,
      unitVariableCost,
      unitGrossProfit,
      grossMarginRate,
      isBreakevenCalculable,
      breakevenUnits,
      breakevenSales,
      monthlySales,
      monthlyProfit,
    };
  }

  /**
   * 計算結果をDOMへ反映する
   */
  function render(metrics) {
    // 損益分岐点
    if (metrics.isBreakevenCalculable) {
      outputs.breakevenCard.classList.remove('result-card--warning');
      outputs.breakevenValues.hidden = false;
      outputs.breakevenWarning.hidden = true;
      outputs.breakevenUnits.textContent = formatUnits(metrics.breakevenUnits);
      outputs.breakevenSales.textContent = formatYen(metrics.breakevenSales);
    } else {
      outputs.breakevenCard.classList.add('result-card--warning');
      outputs.breakevenValues.hidden = true;
      outputs.breakevenWarning.hidden = false;
    }

    // 月間想定利益（黒字：緑 / 赤字：赤 / 0円：グレー）
    const profit = normalizeZero(metrics.monthlyProfit);
    outputs.monthlyProfit.textContent = formatYen(profit);
    outputs.profitCard.classList.remove('is-positive', 'is-negative', 'is-zero');

    if (profit > 0) {
      outputs.profitCard.classList.add('is-positive');
      outputs.profitBadge.textContent = '黒字';
    } else if (profit < 0) {
      outputs.profitCard.classList.add('is-negative');
      outputs.profitBadge.textContent = '赤字';
    } else {
      outputs.profitCard.classList.add('is-zero');
      outputs.profitBadge.textContent = '損益ゼロ';
    }

    // 月間想定売上
    outputs.monthlySales.textContent = formatYen(metrics.monthlySales);

    // 1個あたり粗利・粗利率・販売手数料
    outputs.unitGrossProfit.textContent = formatYen(metrics.unitGrossProfit);
    outputs.grossMarginRate.textContent = formatPercent(metrics.grossMarginRate);
    outputs.unitFeeAmount.textContent = formatYen(metrics.unitFeeAmount);
  }

  function update() {
    const values = {
      unitPrice: parseNonNegativeInt(inputs.unitPrice.value),
      unitCost: parseNonNegativeInt(inputs.unitCost.value),
      otherVariableCost: parseNonNegativeInt(inputs.otherVariableCost.value),
      feeRate: parseFeeRate(inputs.feeRate.value),
      fixedCost: parseNonNegativeInt(inputs.fixedCost.value),
      monthlySalesVolume: parseNonNegativeInt(inputs.monthlySalesVolume.value),
    };

    const metrics = calculateMetrics(values);
    render(metrics);
  }

  // Enterキーによる意図しない送信・リロードを防止
  form.addEventListener('submit', (event) => {
    event.preventDefault();
  });

  // 全入力項目でリアルタイム再計算
  Object.values(inputs).forEach((input) => {
    input.addEventListener('input', update);
    input.addEventListener('change', update);
  });

  // 初期表示時の計算を実行
  update();
})();
