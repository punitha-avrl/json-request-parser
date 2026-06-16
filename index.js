const fileInput = document.getElementById("fileInput");
const loadInfoOutput = document.getElementById("loadInfoOutput");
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
    return;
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

fileInput.addEventListener("change", function (event) {
  const file = event.target.files[0];
  if (!file) {
    return;
  }

  const reader = new FileReader();
  reader.onload = function (e) {
    try {
      const content = JSON.parse(e.target.result);
      const loadProcessorRequests = content.load_processor_requests || {};
      latestRequests = {
        call_ia: JSON.parse(
          content.shipment_details.load_information.full_load_request_json,
        ),
        bnb: JSON.parse(loadProcessorRequests.full_bnb_request_json || "{}"),
        phoenix: JSON.parse(
          loadProcessorRequests.full_phoenix_request_json || "{}",
        ),
        pa: JSON.parse(loadProcessorRequests.full_pa_request_json || "{}"),
      };

      loadInfoOutput.textContent = "File loaded successfully.";

      Object.entries(latestRequests).forEach(([key, value]) => {
        requests[key].textContent = JSON.stringify(value, null, 2);
      });
    } catch (error) {
      loadInfoOutput.textContent = "Error parsing JSON file.";
      console.error(error);
    }
  };
  reader.readAsText(file);
});
