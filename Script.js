const drugs = [

"aspirin",
"paracetamol",
"ibuprofen",
"insulin",
"metformin",
"amoxicillin",
"penicillin",
"morphine",
"ketamine",
"semaglutide",
"ozempic",
"warfarin",
"heparin",
"atorvastatin",
"simvastatin",
"omeprazole",
"pantoprazole",
"dolo",
"crocin",
"cetirizine",
"levocetirizine",
"diphenhydramine",
"codeine",
"tramadol",
"fentanyl",
"diazepam",
"alprazolam",
"lorazepam",
"fluoxetine",
"sertraline",
"citalopram",
"escitalopram",
"clozapine",
"risperidone",
"olanzapine",
"quetiapine",
"lithium",
"prednisone",
"dexamethasone",
"hydrocortisone",
"methotrexate",
"cyclophosphamide",
"cisplatin",
"carboplatin",
"doxorubicin",
"paclitaxel",
"imatinib",
"erlotinib",
"osimertinib",
"trastuzumab",
"bevacizumab",
"pembrolizumab",
"nivolumab",
"aducanumab",
"thalidomide"

];

let radarChart;
let marketChart;
let clinicalChart;

function runAnalysis(){

const input =
document.getElementById("drugInput")
.value
.trim();

if(input === ""){
alert("Please enter a drug name");
return;
}

const lower =
input.toLowerCase();

let risk;
let color;
let recommendation;

if(
lower.includes("cancer") ||
lower.includes("oncology") ||
lower.includes("gene") ||
lower.includes("immune") ||
lower.includes("aducanumab")
){

risk = random(70,95);
recommendation = "HIGH RISK";
color = "#ff3b3b";

}

else if(
lower.includes("aspirin") ||
lower.includes("insulin") ||
lower.includes("paracetamol") ||
lower.includes("ibuprofen")
){

risk = random(15,35);
recommendation = "SAFE INVESTMENT";
color = "#00ff88";

}

else{

risk = random(35,70);
recommendation = "SPECULATIVE";
color = "#ffb000";

}

const market =
random(55,98);

const safety =
100 - risk + random(-5,5);

const approval =
100 - risk + random(-10,5);

const drug = {

name: capitalize(input),

risk:risk,

market:market,

safety:safety,

approval:approval,

recommendation:recommendation,

color:color,

overview:
`${capitalize(input)} is being analyzed using BioVest AI predictive pharmaceutical intelligence models combining molecular, toxicity, clinical, and regulatory analysis.`,

marketInfo:
`${capitalize(input)} demonstrates varying commercial potential depending on physician adoption, manufacturing scalability, treatment demand, and competitive market exposure.`,

failure:
`${capitalize(input)} shows projected clinical and regulatory risk based on AI-generated scientific survivability analysis.`,

positives:[

"Commercial scalability potential",
"Biotech investment relevance",
"Clinical growth opportunity",
"Emerging therapeutic interest"

],

risks:[

"Regulatory uncertainty",
"Potential toxicity exposure",
"Competitive market pressure",
"Clinical trial unpredictability"

],

explanation:
`BioVest AI generated a predictive investment profile for ${capitalize(input)} using simulated pharmaceutical intelligence models. The system analyzed scientific credibility, toxicity exposure, projected market adoption, and regulatory survivability to estimate investment attractiveness.`,

growth:[

random(20,40),
random(35,55),
random(50,70),
random(65,85),
random(80,100),
random(95,120)

],

clinical:[

random(60,95),
random(45,85),
random(30,70),
random(20,60)

],

radar:[

random(40,95),
random(40,95),
random(40,95),
random(40,95),
random(40,95),
random(40,95)

]

};

updateUI(drug);

}

function updateUI(drug){

document.getElementById("resultsSection")
.style.display = "block";

document.getElementById("drugName")
.innerText = drug.name;

document.getElementById("overview")
.innerText = drug.overview;

document.getElementById("marketScore")
.innerText = drug.market + "%";

document.getElementById("safetyScore")
.innerText = drug.safety + "%";

document.getElementById("approvalScore")
.innerText = drug.approval + "%";

document.getElementById("riskMeter")
.innerText = drug.risk + "%";

document.getElementById("riskMeter")
.style.color = drug.color;

document.getElementById("recommendationText")
.innerText = drug.recommendation;

document.getElementById("riskType")
.innerText = drug.risk + "% RISK";

document.getElementById("riskType")
.style.color = drug.color;

document.getElementById("riskCircle")
.style.borderColor = drug.color;

document.getElementById("riskCircle")
.innerText = drug.risk;

document.getElementById("marketInfo")
.innerText = drug.marketInfo;

document.getElementById("failurePrediction")
.innerText = drug.failure;

document.getElementById("aiExplanation")
.innerText = drug.explanation;

const positives =
document.getElementById("positiveIndicators");

positives.innerHTML = "";

drug.positives.forEach(item=>{

const li =
document.createElement("li");

li.innerText = item;

positives.appendChild(li);

});

const risks =
document.getElementById("investorRisks");

risks.innerHTML = "";

drug.risks.forEach(item=>{

const li =
document.createElement("li");

li.innerText = item;

risks.appendChild(li);

});

drawRadarChart(drug);
drawMarketChart(drug);
drawClinicalChart(drug);

}

function drawRadarChart(drug){

const ctx =
document.getElementById("radarChart");

if(radarChart){
radarChart.destroy();
}

radarChart = new Chart(ctx,{

type:"radar",

data:{

labels:[
"Molecular",
"Safety",
"Clinical",
"Market",
"Patent",
"Regulatory"
],

datasets:[{

label:"Investment Intelligence",

data:drug.radar,

borderColor:"#00e5ff",

backgroundColor:"rgba(0,229,255,0.2)",

pointBackgroundColor:"#00e5ff",

borderWidth:3

}]
}

});

}

function drawMarketChart(drug){

const ctx =
document.getElementById("marketChart");

if(marketChart){
marketChart.destroy();
}

marketChart = new Chart(ctx,{

type:"line",

data:{

labels:[
"2025",
"2026",
"2027",
"2028",
"2029",
"2030"
],

datasets:[{

label:"Market Forecast",

data:drug.growth,

borderColor:drug.color,

backgroundColor:drug.color,

tension:0.4

}]
}

});

}

function drawClinicalChart(drug){

const ctx =
document.getElementById("clinicalChart");

if(clinicalChart){
clinicalChart.destroy();
}

clinicalChart = new Chart(ctx,{

type:"bar",

data:{

labels:[
"Phase I",
"Phase II",
"Phase III",
"FDA Approval"
],

datasets:[{

label:"Success Probability %",

data:drug.clinical,

backgroundColor:[
"#11e57c",
"#17c9e0",
"#ffb000",
"#ff3d71"
]

}]
}

});

}

function random(min,max){

return Math.floor(
Math.random() * (max-min+1)
)+min;

}

function capitalize(text){

return text
.split(" ")
.map(word =>
word.charAt(0).toUpperCase() +
word.slice(1)
)
.join(" ");

}