let radarChart;
let barChart;
let lineChart;

function analyzeDrug() {

  const name =
    document
      .getElementById("drugInput")
      .value
      .trim();

  if (!name) {

    alert("Please enter a drug name.");

    return;
  }

  document
    .getElementById("loading")
    .classList
    .remove("hidden");

  document
    .getElementById("results")
    .classList
    .add("hidden");

  setTimeout(() => {

    document
      .getElementById("loading")
      .classList
      .add("hidden");

    document
      .getElementById("results")
      .classList
      .remove("hidden");

    const drug =
      generateDrug(name);

    updateUI(drug);

  }, 1500);
}

function generateDrug(name) {

  const score =
    random(30, 95);

  let risk;

  if (score >= 75) {
    risk = "LOW";
  }

  else if (score >= 50) {
    risk = "MEDIUM";
  }

  else {
    risk = "HIGH";
  }

  return {

    score: score,

    verdict:
      risk === "LOW"
        ? "SAFE INVESTMENT"
        : risk === "MEDIUM"
        ? "SPECULATIVE"
        : "HIGH RISK",

    risk: risk,

    purpose:
      "AI-generated pharmaceutical investment analysis.",

    prevention:
      "Potential disease prevention under investigation.",

    cure:
      "Clinical therapeutic effects currently analyzed.",

    fda:
      risk === "HIGH"
        ? "Clinical Trials"
        : "FDA Reviewed",

    approval:
      random(35, 95) + "%",

    marketFit:
      risk === "HIGH"
        ? "Volatile market compatibility."
        : "Strong market compatibility.",

    safetyRisk:
      risk === "HIGH"
        ? "High toxicity exposure."
        : "Acceptable safety profile.",

    regulatoryRisk:
      risk === "HIGH"
        ? "Elevated regulatory uncertainty."
        : "Low regulatory exposure.",

    investorConfidence:
      risk === "HIGH"
        ? "Weak investor confidence."
        : "Strong institutional confidence.",

    commercialPotential:
      "$" + random(5, 200) + " Billion Market",

    failureProbability:
      risk === "HIGH"
        ? "High probability of clinical failure."
        : "Moderate failure exposure.",

    marketSaturation:
      risk === "HIGH"
        ? "Low physician adoption."
        : "Moderately saturated market.",

    radar: [

      random(40, 95),
      random(35, 90),
      random(45, 92),
      random(30, 88),
      random(50, 98),
      random(35, 90)

    ],

    strengths: [

      "Strong AI-detected market opportunity",

      "Potential commercial scalability",

      "High scientific innovation potential"

    ],

    risks: [

      "Regulatory uncertainty",

      "Unknown long-term toxicity",

      "Clinical validation still required"

    ],

    failures: [

      "Regulatory rejection",

      "Weak clinical efficacy",

      "Toxicity concerns",

      "Poor physician adoption"

    ],

    explanation:
      "BioVest AI generated a predictive pharmaceutical investment profile using simulated clinical, regulatory, market, and toxicity intelligence models. The system identified investment exposure based on scientific validation probability, market adoption likelihood, regulatory risk, and projected commercial viability."

  };
}

function updateUI(drug) {

  document.getElementById("scoreValue").innerText =
    drug.score;

  document.getElementById("investmentVerdict").innerText =
    drug.verdict;

  document.getElementById("mainExplanation").innerText =
    drug.explanation;

  document.getElementById("purpose").innerText =
    drug.purpose;

  document.getElementById("prevention").innerText =
    drug.prevention;

  document.getElementById("cure").innerText =
    drug.cure;

  document.getElementById("fda").innerText =
    drug.fda;

  document.getElementById("approval").innerText =
    drug.approval;

  document.getElementById("marketFit").innerText =
    drug.marketFit;

  document.getElementById("safetyRisk").innerText =
    drug.safetyRisk;

  document.getElementById("regulatoryRisk").innerText =
    drug.regulatoryRisk;

  document.getElementById("investorConfidence").innerText =
    drug.investorConfidence;

  document.getElementById("commercialPotential").innerText =
    drug.commercialPotential;

  document.getElementById("failureProbability").innerText =
    drug.failureProbability;

  document.getElementById("marketSaturation").innerText =
    drug.marketSaturation;

  document.getElementById("aiText").innerText =
    drug.explanation;

  updateRiskMeter(drug);

  updateLists(drug);

  createRadar(drug.radar);

  createBar(drug.score);

  createLine();
}

function updateRiskMeter(drug) {

  const ring =
    document.getElementById("scoreRing");

  const badge =
    document.getElementById("riskBadge");

  const meterFill =
    document.getElementById("meterFill");

  const meterText =
    document.getElementById("meterText");

  ring.className =
    "score-ring";

  meterFill.className =
    "meter-fill";

  if (drug.risk === "LOW") {

    ring.classList.add("green-ring");

    badge.className =
      "risk-safe";

    badge.innerText =
      "LOW RISK";

    meterFill.classList.add("green-meter");

    meterFill.style.width =
      "90%";

    meterText.innerText =
      "LOW RISK";
  }

  else if (drug.risk === "MEDIUM") {

    ring.classList.add("orange-ring");

    badge.className =
      "risk-medium";

    badge.innerText =
      "MODERATE RISK";

    meterFill.classList.add("orange-meter");

    meterFill.style.width =
      "60%";

    meterText.innerText =
      "MODERATE RISK";
  }

  else {

    ring.classList.add("red-ring");

    badge.className =
      "risk-high";

    badge.innerText =
      "HIGH RISK";

    meterFill.classList.add("red-meter");

    meterFill.style.width =
      "35%";

    meterText.innerText =
      "HIGH RISK";
  }
}

function updateLists(drug) {

  const strengths =
    document.getElementById("strengths");

  strengths.innerHTML = "";

  drug.strengths.forEach(item => {

    strengths.innerHTML += `
      <div class="strength">
        ${item}
      </div>
    `;

  });

  const risks =
    document.getElementById("risks");

  risks.innerHTML = "";

  drug.risks.forEach(item => {

    risks.innerHTML += `
      <div class="risk">
        ${item}
      </div>
    `;

  });

  const failures =
    document.getElementById("failurePredictions");

  failures.innerHTML = "";

  drug.failures.forEach(item => {

    failures.innerHTML += `
      <div class="failure-box">
        ${item}
      </div>
    `;

  });
}

function createRadar(values) {

  if (radarChart) {
    radarChart.destroy();
  }

  radarChart =
    new Chart(

      document.getElementById("radarChart"),

      {

        type: "radar",

        data: {

          labels: [

            "Molecular",
            "Safety",
            "Clinical",
            "Market",
            "Patent",
            "Regulatory"

          ],

          datasets: [{

            label:
              "Investment Intelligence",

            data:
              values,

            backgroundColor:
              "rgba(0,229,255,0.2)",

            borderColor:
              "#00E5FF",

            borderWidth:
              3
          }]
        }
      }
    );
}

function createBar(score) {

  if (barChart) {
    barChart.destroy();
  }

  barChart =
    new Chart(

      document.getElementById("barChart"),

      {

        type: "bar",

        data: {

          labels: [

            "Phase I",
            "Phase II",
            "Phase III",
            "FDA Approval"

          ],

          datasets: [{

            label:
              "Success Probability %",

            data: [

              score + 5,
              score,
              score - 10,
              score - 20

            ],

            backgroundColor: [

              "#00E676",
              "#00E5FF",
              "orange",
              "#FF3D6B"

            ]
          }]
        }
      }
    );
}

function createLine() {

  if (lineChart) {
    lineChart.destroy();
  }

  lineChart =
    new Chart(

      document.getElementById("lineChart"),

      {

        type: "line",

        data: {

          labels: [

            "2024",
            "2025",
            "2026",
            "2027",
            "2028"

          ],

          datasets: [{

            label:
              "Projected Market Growth",

            data: [

              20,
              40,
              55,
              70,
              92

            ],

            borderColor:
              "#00E5FF",

            backgroundColor:
              "rgba(0,229,255,0.2)",

            fill: true,

            tension: 0.4
          }]
        }
      }
    );
}

function random(min, max) {

  return Math.floor(
    Math.random() *
    (max - min + 1)
  ) + min;
}