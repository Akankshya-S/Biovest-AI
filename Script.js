function runAnalysis() {
  const drugInput = document
    .getElementById("drugInput")
    .value.trim()
    .toLowerCase();

  if (!drugInput) {
    alert("Please enter a drug name");
    return;
  }

  const drugs = {
    aspirin: {
      name: "Aspirin",
      risk: 18,
      market: 92,
      safety: 95,
      approval: 97,
      growth: [30, 38, 42, 50, 56, 63],
      recommendation: "STRONG INVESTMENT",
      color: "#00ff88",
      overview:
        "Aspirin is a widely established anti-inflammatory and blood-thinning medication with extremely high clinical reliability and global adoption.",
      marketInfo:
        "The drug has strong long-term market demand due to cardiovascular usage and over-the-counter accessibility.",
      failure:
        "Very low failure probability due to decades of validated safety and efficacy data.",
      positives: [
        "Strong historical safety profile",
        "Massive global adoption",
        "Low regulatory uncertainty",
        "Stable commercial performance"
      ],
      risks: [
        "Generic market saturation",
        "Limited explosive growth potential"
      ],
      aiExplanation:
        "BioVest AI classifies Aspirin as a low-risk pharmaceutical investment because of its extremely stable clinical history, global physician trust, strong commercial adoption, and minimal regulatory exposure."
    },

    paracetamol: {
      name: "Paracetamol",
      risk: 22,
      market: 90,
      safety: 91,
      approval: 96,
      growth: [25, 32, 37, 45, 52, 58],
      recommendation: "SAFE INVESTMENT",
      color: "#00ff88",
      overview:
        "Paracetamol is one of the most commonly used pain-relief medications worldwide with high physician acceptance.",
      marketInfo:
        "The medication has consistent market stability due to high recurring global demand.",
      failure:
        "Low scientific failure probability with established regulatory approval.",
      positives: [
        "Strong global demand",
        "Reliable commercial performance",
        "Trusted safety profile"
      ],
      risks: [
        "Overdose toxicity concerns",
        "Heavy competition from generics"
      ],
      aiExplanation:
        "BioVest AI identifies Paracetamol as a commercially stable pharmaceutical product with low scientific uncertainty and predictable market demand."
    },

    ibuprofen: {
      name: "Ibuprofen",
      risk: 28,
      market: 88,
      safety: 84,
      approval: 94,
      growth: [28, 35, 39, 47, 53, 61],
      recommendation: "LOW RISK",
      color: "#00ff88",
      overview:
        "Ibuprofen is a globally adopted NSAID medication used extensively for pain and inflammation management.",
      marketInfo:
        "Strong recurring demand exists across hospitals, pharmacies, and consumer healthcare markets.",
      failure:
        "Low probability of regulatory or scientific failure.",
      positives: [
        "Established market dominance",
        "Strong physician trust",
        "Large consumer base"
      ],
      risks: [
        "Gastrointestinal side effects",
        "Long-term kidney risk"
      ],
      aiExplanation:
        "BioVest AI rates Ibuprofen as a low-risk investment due to its commercial maturity and consistent market performance."
    },

    aducanumab: {
      name: "Aducanumab",
      risk: 86,
      market: 55,
      safety: 40,
      approval: 48,
      growth: [80, 65, 50, 44, 38, 32],
      recommendation: "HIGH RISK",
      color: "#ff3b3b",
      overview:
        "Aducanumab is an Alzheimer's treatment associated with major controversy regarding efficacy and regulatory approval.",
      marketInfo:
        "Commercial adoption remains uncertain because of pricing, physician skepticism, and reimbursement issues.",
      failure:
        "High probability of commercial underperformance and regulatory backlash.",
      positives: [
        "Large Alzheimer’s market opportunity",
        "High media visibility"
      ],
      risks: [
        "Weak clinical efficacy",
        "FDA controversy",
        "Investor uncertainty",
        "Safety concerns"
      ],
      aiExplanation:
        "BioVest AI flags Aducanumab as a high-risk pharmaceutical investment because of uncertain clinical effectiveness, regulatory controversy, and weak investor confidence."
    },

    thalidomide: {
      name: "Thalidomide",
      risk: 96,
      market: 35,
      safety: 12,
      approval: 20,
      growth: [60, 50, 42, 34, 28, 22],
      recommendation: "AVOID",
      color: "#ff0000",
      overview:
        "Thalidomide is historically associated with severe birth defects and one of the largest pharmaceutical safety disasters.",
      marketInfo:
        "The drug carries heavy ethical, regulatory, and public perception challenges.",
      failure:
        "Extremely high reputational and regulatory risk.",
      positives: [
        "Limited oncology applications"
      ],
      risks: [
        "Severe toxicity history",
        "Regulatory restrictions",
        "Negative public perception",
        "Major liability exposure"
      ],
      aiExplanation:
        "BioVest AI strongly advises against investment exposure due to extreme regulatory risk, safety history, and reputational concerns."
    },

    pembrolizumab: {
      name: "Pembrolizumab",
      risk: 34,
      market: 96,
      safety: 76,
      approval: 92,
      growth: [40, 48, 58, 68, 79, 92],
      recommendation: "HIGH POTENTIAL",
      color: "#00d9ff",
      overview:
        "Pembrolizumab is a highly successful immunotherapy drug with strong oncology performance.",
      marketInfo:
        "Massive commercial demand exists across multiple cancer treatment markets.",
      failure:
        "Moderate scientific risk due to immunotherapy complexity.",
      positives: [
        "Strong oncology adoption",
        "Large market growth",
        "High physician confidence"
      ],
      risks: [
        "Immune-related side effects",
        "Expensive treatment pricing"
      ],
      aiExplanation:
        "BioVest AI identifies Pembrolizumab as a high-growth pharmaceutical opportunity with strong market expansion potential and high investor attractiveness."
    }
  };

  const drug = drugs[drugInput];

  if (!drug) {
    alert("Drug not found in BioVest AI database");
    return;
  }

  document.getElementById("resultsSection").style.display = "block";

  document.getElementById("drugName").innerHTML = drug.name;
  document.getElementById("overview").innerHTML = drug.overview;

  document.getElementById("riskMeter").innerHTML =
    `${drug.risk}% Risk`;

  document.getElementById("riskMeter").style.color = drug.color;

  document.getElementById("marketScore").innerHTML =
    `${drug.market}%`;

  document.getElementById("safetyScore").innerHTML =
    `${drug.safety}%`;

  document.getElementById("approvalScore").innerHTML =
    `${drug.approval}%`;

  document.getElementById("recommendation").innerHTML =
    drug.recommendation;

  document.getElementById("recommendation").style.color =
    drug.color;

  document.getElementById("marketInfo").innerHTML =
    drug.marketInfo;

  document.getElementById("failurePrediction").innerHTML =
    drug.failure;

  document.getElementById("positiveIndicators").innerHTML =
    drug.positives.map(item => `<li>${item}</li>`).join("");

  document.getElementById("investorRisks").innerHTML =
    drug.risks.map(item => `<li>${item}</li>`).join("");

  document.getElementById("aiExplanation").innerHTML =
    drug.aiExplanation;

  renderChart(drug);
}

let chart;

function renderChart(drug) {
  const ctx = document.getElementById("marketChart");

  if (chart) {
    chart.destroy();
  }

  chart = new Chart(ctx, {
    type: "line",
    data: {
      labels: [
        "2025",
        "2026",
        "2027",
        "2028",
        "2029",
        "2030"
      ],
      datasets: [
        {
          label: `${drug.name} Market Forecast`,
          data: drug.growth,
          borderColor: drug.color,
          backgroundColor: drug.color,
          tension: 0.4,
          fill: false
        }
      ]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          labels: {
            color: "white"
          }
        }
      },
      scales: {
        x: {
          ticks: {
            color: "white"
          }
        },
        y: {
          ticks: {
            color: "white"
          }
        }
      }
    }
  });
}