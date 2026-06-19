const fileInput = document.getElementById("fileInput");
const loadInfoOutput = document.getElementById("loadInfoOutput");
const stopCount = document.getElementById("stop-count");
const stopWrapper = document.getElementById("stop-info-wrapper");
const stopToggleButton = document.querySelector(
  '[data-target="stop-info-wrapper"]',
);
const loadInfoContainer = document.getElementById("load-info-container");
const expandAllWrapper = document.getElementById("expand-all-wrapper");
const expandAllButton = document.querySelector(".expand-all-button");
const loadBasicInfoContainer = document.getElementById(
  "load-basic-info-container",
);
const rateInfoContainer = document.getElementById("rate-info-container");
const stopInfoContainer = document.getElementById("stop-info-container");
const baseRateInfoContainer = document.getElementById(
  "base-rate-info-container",
);
const pricingTracesList = document.getElementById("pricing-traces-list");
const requests = {
  call_ia: document.getElementById("call_ia-info-container"),
  bnb: document.getElementById("bnb-info-container"),
  phoenix: document.getElementById("phoenix-info-container"),
  pa: document.getElementById("pa-info-container"),
};

const copyButtons = document.querySelectorAll(".copy-button");
let latestRequests = {};

async function copyRequestBody(type) {
  const request = latestRequests[type];
  if (!request) {
    return false;
  }

  try {
    await navigator.clipboard.writeText(JSON.stringify(request, null, 2));
    return true;
  } catch (error) {
    console.error("Clipboard write failed", error);
    return false;
  }
}

copyButtons.forEach((button) => {
  button.addEventListener("click", async () => {
    const target = button.dataset.target;
    const success = await copyRequestBody(target);
    if (success) {
      const originalText = button.textContent;
      button.textContent = "Copied!";
      setTimeout(() => {
        button.textContent = originalText;
      }, 1500);
    }
  });
});

function setStatus(message, isError = false) {
  loadInfoOutput.textContent = message;
  loadInfoOutput.style.color = isError ? "#b91c1c" : "#334155";
}

function createInfoList(container, data, exceptions = []) {
  container.innerHTML = "";
  const entries = Object.entries(data).filter(
    ([key]) => !exceptions.includes(key),
  );
  if (!entries.length) {
    container.textContent = "No data available.";
    return;
  }
  entries.forEach(([key, value]) => {
    const infoItem = document.createElement("div");
    infoItem.className = "field-row";
    infoItem.innerHTML = `
      <span class="field-key">${key}</span>
      <span class="field-value">${value ?? "-"}</span>
    `;
    container.appendChild(infoItem);
  });
}

function createAccordionItem(title, bodyHtml, index) {
  return `
    <div class="accordion-item">
      <button type="button" class="accordion-summary" data-accordion-index="${index}">
        <h5>${title}</h5>
        <span class="accordion-toggle">Expand</span>
      </button>
      <div id="accordion-panel-${index}" class="accordion-panel">${bodyHtml}</div>
    </div>
  `;
}

function sortPricingTraces(traces) {
  return [...traces].sort((a, b) => {
    const nameA = (a.tree_name || "").toLowerCase();
    const nameB = (b.tree_name || "").toLowerCase();
    const isPreA = nameA.startsWith("pre");
    const isPreB = nameB.startsWith("pre");
    const isPostA = nameA.startsWith("post");
    const isPostB = nameB.startsWith("post");

    if (isPreA && !isPreB) return -1;
    if (isPreB && !isPreA) return 1;
    if (isPostA && !isPostB) return 1;
    if (isPostB && !isPostA) return -1;

    return nameA.localeCompare(nameB);
  });
}

function renderLoadInfo(loadInfo, stops) {
  const exceptions = [
    "avrl_process_id",
    "full_load_request_json",
    "gp_str1",
    "gp_str2",
    "gp_str3",
    "gp_json",
  ];
  createInfoList(loadBasicInfoContainer, loadInfo, exceptions);
  stopCount.textContent = `Stops: ${stops.length}`;

  if (!stops.length) {
    stopInfoContainer.textContent = "No stop details available.";
    stopWrapper.classList.add("hidden");
    document.querySelector('[data-target="stop-info-wrapper"]').textContent =
      "No stops";
    return;
  }

  stopInfoContainer.innerHTML = "";
  stops.forEach((stop, index) => {
    const stopItem = document.createElement("div");
    stopItem.className = "stop-item";
    stopItem.innerHTML = `
      <div class="stop-item__header">
        <strong>Stop ${index + 1}</strong>
        <span>${stop.type || "Unknown"}</span>
      </div>
      <div class="stop-field">
        <span class="stop-field__label">City</span>
        <span>${stop.city || "-"}</span>
        <span class="stop-field__label">State</span>
        <span>${stop.state || "-"}</span>
        <span class="stop-field__label">Country</span>
        <span>${stop.country || "-"}</span>
        <span class="stop-field__label">Postal</span>
        <span>${stop.postal_code || "-"}</span>
        <span class="stop-field__label">Facility</span>
        <span>${stop.facility || "-"}</span>
        <span class="stop-field__label">Distance</span>
        <span>${stop.segment_distance_from_here_to_next_stop || "-"}</span>
      </div>
    `;
    stopInfoContainer.appendChild(stopItem);
  });
  stopWrapper.classList.add("hidden");
  if (stopToggleButton) {
    stopToggleButton.textContent = "Show stops";
    stopToggleButton.disabled = false;
  }
}

function renderRateInfo(rateInfo) {
  const exceptions = [
    "avrl_process_id",
    "gp_float1",
    "gp_float2",
    "gp_float3",
    "gp_str1",
    "gp_str2",
    "gp_str3",
    "gp_json",
  ];
  createInfoList(rateInfoContainer, rateInfo, exceptions);
}

function renderBaseRateSetup(baseRateSetup, naive_base_rate_obj) {
  baseRateInfoContainer.innerHTML = "";
  if (!baseRateSetup.length) {
    baseRateInfoContainer.textContent = "No base rate setup available.";
    return;
  }

  baseRateSetup.forEach((setup, index) => {
    if (
      setup.output_float == null &&
      (setup.output_string == null ||
        setup.output_string === "" ||
        setup.output_string === "NA" ||
        setup.output_string.toLowerCase() === "none")
    ) {
      return;
    }
    const title = `${setup.type || "Unknown type"} / ${setup.subtype || "Unknown subtype"}`;
    const bodyHtml = `
      <div class="info-list">
      <div>
        <span class="field-key">Output String: </span><span class="field-value">${setup.output_string ?? "-"}</span></div>
        <div>
        <span class="field-key">Output Float: </span><span class="field-value"> ${setup.output_float ?? "-"}</span></div>
      </div>
    `;

    baseRateInfoContainer.insertAdjacentHTML(
      "beforeend",
      createAccordionItem(title, bodyHtml, index),
    );
  });
}

function renderPricingTrace(pricingTrace) {
  pricingTracesList.innerHTML = "";
  if (!pricingTrace.length) {
    pricingTracesList.textContent = "No pricing trace data available.";
    return;
  }

  const sortedTraces = sortPricingTraces(pricingTrace);
  sortedTraces.forEach((trace) => {
    const traceItem = document.createElement("div");
    traceItem.className = "trace-item";
    traceItem.innerHTML = `
      <strong>${trace.tree_name || "Unnamed tree"}</strong>
      <div>Type: ${trace.type ?? "-"}</div>
      <div>Series ID: ${trace.series_id ?? "-"}</div>
      <div>Condition ID: ${trace.condition_id ?? "-"}</div>
      <div>Source ID: ${trace.source_id ?? "-"}</div>
      <div>Amount: ${trace.amount ?? "-"}</div>
      <div>Reason: ${trace.reason ?? "-"}</div>
      <div>Details: ${trace.details ?? "-"}</div>
    `;
    pricingTracesList.appendChild(traceItem);
  });
}

function renderRequestContainers(content) {
  const loadProcessorRequests = content.load_processor_requests || {};
  latestRequests = {
    call_ia: JSON.parse(
      content.shipment_details.load_information.full_load_request_json || "{}",
    ),
    bnb: JSON.parse(loadProcessorRequests.full_bnb_request_json || "{}"),
    phoenix: JSON.parse(
      loadProcessorRequests.full_phoenix_request_json || "{}",
    ),
    pa: JSON.parse(loadProcessorRequests.full_pa_request_json || "{}"),
  };

  Object.entries(latestRequests).forEach(([key, value]) => {
    requests[key].textContent = JSON.stringify(value, null, 2);
  });
}

function loadContent(content) {
  const loadInfo = content.shipment_details.load_information || {};
  const rateInfo = content.shipment_details.rate_information || {};
  const stopsInfo = content.shipment_details.stops_info || [];
  const baseRateSetup = content.shipment_details.base_rate_setup || [];
  const pricingTrace = content.shipment_details.pricing_trace || [];

  const naive_base_rate_obj = content.shipment_details.pricing_trace.find(
    (trace) => trace.type === "naive_base_rate",
  );
  console.log("naive_base_rate_obj", naive_base_rate_obj);
  renderRequestContainers(content);
  renderLoadInfo(loadInfo, stopsInfo);
  renderRateInfo(rateInfo);
  renderBaseRateSetup(baseRateSetup, naive_base_rate_obj);
  renderPricingTrace(pricingTrace);
  setStatus("File loaded successfully.");
  showPanelsOnLoad();
}

function showPanelsOnLoad() {
  if (loadInfoContainer) {
    loadInfoContainer.classList.remove("hidden");
  }

  if (stopWrapper && stopToggleButton) {
    stopWrapper.classList.add("hidden");
    stopToggleButton.textContent = "Show stops";
  }
}

function parseFile(file) {
  const reader = new FileReader();
  reader.onload = function (event) {
    try {
      const content = JSON.parse(event.target.result);
      loadContent(content);
    } catch (error) {
      setStatus("Invalid JSON file.", true);
      console.error(error);
    }
  };
  reader.readAsText(file);
}

function fetchDefaultJson() {
  fetch("./test.json")
    .then((response) => {
      if (!response.ok) {
        throw new Error(`Failed to load default JSON: ${response.status}`);
      }
      return response.json();
    })
    .then((data) => {
      loadContent(data);
    })
    .catch((error) => {
      setStatus("Unable to load default JSON.", true);
      console.error(error);
    });
}

fileInput.addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file) {
    return;
  }
  parseFile(file);
});

document.addEventListener("click", (event) => {
  const toggleButton = event.target.closest(".toggle-button");
  if (toggleButton) {
    const targetId = toggleButton.dataset.target;
    const target = document.getElementById(targetId);
    if (!target) {
      return;
    }
    target.classList.toggle("hidden");
    toggleButton.textContent = target.classList.contains("hidden")
      ? "Show stops"
      : "Hide stops";
  }

  const accordionButton = event.target.closest(".accordion-summary");
  if (accordionButton) {
    const index = accordionButton.dataset.accordionIndex;
    const panel = document.getElementById(`accordion-panel-${index}`);
    if (!panel) {
      return;
    }
    panel.classList.toggle("open");
    const toggleText = accordionButton.querySelector(".accordion-toggle");
    if (toggleText) {
      toggleText.textContent = panel.classList.contains("open")
        ? "Collapse"
        : "Expand";
    }
  }
  if (
    event.target.closest(".expand-all-button") &&
    event.target.closest(".expand-all-button").dataset.target ==
      "expand-all-wrapper"
  ) {
    const expandablePanels = document.querySelectorAll(".accordion-toggle");
    const expandAllButton = event.target.closest(".expand-all-button");
    expandAllButton.classList.toggle("open");
    if (expandAllButton) {
      expandAllButton.textContent = expandAllButton.classList.contains("open")
        ? "Collapse All"
        : "Expand All";
    }
    expandablePanels.forEach((panel) => {
      const index = panel.closest(".accordion-summary").dataset.accordionIndex;
      const targetPanel = document.getElementById(`accordion-panel-${index}`);
      if (targetPanel) {
        if (expandAllButton.classList.contains("open")) {
          targetPanel.classList.add("open");
        } else {
          targetPanel.classList.remove("open");
        }

        const toggleText = panel
          .closest(".accordion-summary")
          .querySelector(".accordion-toggle");
        if (toggleText) {
          toggleText.textContent = targetPanel.classList.contains("open")
            ? "Collapse"
            : "Expand";
        }
      }
    });
  }
});

// fetchDefaultJson();
