let selectedMap = "";

const mapNames = {
  Wakakusa: "ワカクサ本島",
  Cyan: "シアンの砂浜",
  Taupe: "トープ洞窟",
  Unohana: "ウノハナ雪原",
  LapisLazuli: "ラピスラズリ湖畔",
  Gold: "ゴールド旧発電所",
  WakakusaEX: "ワカクサEX"
};

// 各マップの必要ねむけパワー
const NemukePower = {
  Wakakusa: { 3: 0, 4: 965232, 5: 2073695, 6: 4626380, 7: 8331417, 8: 19563553 },
  Cyan: { 3: 0, 4: 1574330, 5: 3511234, 6: 7162381, 7: 13488264, 8: 30491710 },
  Taupe: { 3: 0, 4: 1829448, 5: 4626380, 6: 9935824, 7: 19563553, 8: 43706487 },
  Unohana: { 3: 0, 4: 2821380, 5: 7162381, 6: 15469184, 7: 28772756, 8: 65693395 },
  LapisLazuli: { 3: 0, 4: 3153520, 5: 7730435, 6: 16659808, 7: 30491710, 8: 68664246 },
  Gold: { 3: 0, 4: 6012320, 5: 14350575, 6: 30491900, 7: 49918886, 8: 97395900 },
  WakakusaEX: { 3: 0, 4: 6828153, 5: 14927832, 6: 31881900, 7: 50004200, 8: 97371750 },
};

// =====================
// 入力欄にカンマ区切り追加（htmlでtype="text"）
// =====================
const kabienergyInput = document.getElementById("kabienergy");

kabienergyInput.addEventListener("input", () => {
  // まず数字以外を削除（カンマも消す）
  let value = kabienergyInput.value.replace(/[^0-9]/g, '');
  if (value !== '') {
    kabienergyInput.value = Number(value).toLocaleString(); // カンマ付きに変換
  } else {
    kabienergyInput.value = '';
  }
});

// =====================
// マップ選択ボタンの設定
// =====================
function setupChoiceButtons() {
  const buttons = document.querySelectorAll(".choice-btn");

  buttons.forEach(btn => {
    btn.addEventListener("click", () => {
      buttons.forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      selectedMap = btn.dataset.key;
    });
  });
}

// =====================
// 計算ボタンの設定
// =====================
function setupCalcButton() {
  const calcButton = document.querySelector(".button-container button");

  calcButton.addEventListener("click", () => {
    const energyInput = kabienergyInput.value.replace(/,/g, ''); // カンマを除去
    const energyValue = Number(energyInput);
    const resultDiv = document.getElementById("result");

    if (!selectedMap) {
      resultDiv.textContent = "⚠️ マップを選んでください！";
      return;
    }

    if (isNaN(energyValue) || energyValue <= 0) {
      resultDiv.textContent = "⚠️ カビゴンエナジーを入力してください！";
      return;
    }

    drawChart(selectedMap, energyValue);

    let resultText = `<div>マップ: ${mapNames[selectedMap]}</div>
              <table class="result-table">
                <tr><th>匹数</th><th>スコア</th><th>睡眠時間</th></tr>`;

    // 3～8匹でループ
    for (let count = 3; count <= 8; count++) {
      const requiredEnergy = NemukePower[selectedMap][count];
      if (requiredEnergy === undefined) continue;

      // ① requiredSleepScore
      const requiredSleepScore = Math.ceil(requiredEnergy / energyValue);

      if (requiredSleepScore > 100) {
        // 100を超えたらハイフンのみを表に表示
        resultText += `<tr>
                        <td>${count}匹</td>
                        <td>-</td>
                        <td>-</td>
                      </tr>`;
      } else {
        // ② requiredSleepTime（小数点切り上げ＋加算5）
        let requiredSleepTime = Math.ceil(requiredSleepScore * 8.5 * 60 / 100) + 5;

        // ③ 時間と分に変換
        const hours = Math.floor(requiredSleepTime / 60);
        const minutes = requiredSleepTime % 60;

        resultText += `<tr>
                        <td>${count}匹</td>
                        <td><span class="num">${requiredSleepScore}</span>点</td>
                        <td><span class="num">${hours}</span>時間<span class="num">${minutes}</span>分</td>
                      </tr>`;
      }
    }

    resultText += `</table>`;

    resultDiv.innerHTML = resultText;
  });
}

// =====================
// グラフ描画関数（Chart.js使用）
// =====================
let chartInstance = null;

function drawChart(mapKey) {
  const ctxId = "chartCanvas";
  let canvas = document.getElementById(ctxId);

  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.id = ctxId;
    const container = document.getElementById("chart-container");
    container.appendChild(canvas);
  }

  const data = NemukePower[mapKey];
  const labels = Object.keys(data);   // 出現数（3～8）
  const values = Object.values(data); // 各ねむけパワー

  // ▼ 現在のカビゴンエナジー × スコア を計算
  const energyInput = kabienergyInput.value.replace(/,/g, '');
  const energyValue = Number(energyInput) || 0;
  const markerValue17 = energyValue * 17;   // 1.5h (SleepScore=17)
  const markerValue100 = energyValue * 100; // 8.5h (SleepScore=100)

  const chartData = {
    labels: labels,
    datasets: [{
      label: `${mapNames[mapKey]} のねむけパワー`,
      data: values,
      backgroundColor: 'rgba(0, 120, 215, 0.5)',
      borderColor: 'rgba(0, 120, 215, 1)',
      borderWidth: 1,
      barThickness: 30
    }]
  };

  // ▼ カスタムプラグイン：縦線ラベルを枠外に描画
  const sleepLineLabelPlugin = {
    id: 'sleepLineLabel',
    afterDraw(chart) {
      const {ctx, chartArea, scales} = chart;
      ctx.save();
      ctx.font = 'bold 14px sans-serif';
      ctx.fillStyle = '#C0392B'; // 落ち着いた赤
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';

      // 1時間半睡眠ラベル
      if (markerValue17) {
        const x17 = scales.x.getPixelForValue(markerValue17);
        ctx.fillText('1時間半睡眠', x17, chartArea.top - 20);
      }

      // 8時間半睡眠ラベル
      if (markerValue100) {
        const x100 = scales.x.getPixelForValue(markerValue100);
        ctx.fillText('8時間半睡眠', x100, chartArea.top - 20);
      }

      ctx.restore();
    }
  };

  const config = {
    type: 'bar',
    data: chartData,
    options: {
      indexAxis: 'y',
      layout: {
        padding: {
          top: 40  // ←上部に余白
        }
      },
      scales: {
        x: {
          beginAtZero: true,
          title: {
            display: true,
            text: 'ねむけパワー'
          }
        },
        y: {
          title: {
            display: true,
            text: '出現数'
          }
        }
      },
      plugins: {
        legend: { display: false },
        title: {
          display: true,
          text: `${mapNames[mapKey]}`,
          position: 'bottom',
          font: { size: 16, weight: 'bold' }
        },
        annotation: {
          annotations: {
            sleepLine17: {
              type: 'line',
              xMin: markerValue17,
              xMax: markerValue17,
              borderColor: '#C0392B',
              borderWidth: 2
            },
            sleepLine100: {
              type: 'line',
              xMin: markerValue100,
              xMax: markerValue100,
              borderColor: '#C0392B',
              borderWidth: 2
            }
          }
        }
      }
    },
    plugins: [sleepLineLabelPlugin]
  };

  if (chartInstance) chartInstance.destroy();
  chartInstance = new Chart(canvas, config);
}


// =====================
// ページ読み込み時にセットアップ
// =====================
window.addEventListener("DOMContentLoaded", () => {
  setupChoiceButtons();
  setupCalcButton();
});
