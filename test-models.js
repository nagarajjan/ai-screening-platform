async function testModelAPI() {
  console.log("--- 1. Testing GET /api/admin/models ---");
  const getRes = await fetch("http://localhost:3000/api/admin/models");
  const getData = await getRes.json();
  console.log("Success:", getData.success);
  console.log("Supported Models Count:", getData.supportedModels?.length);
  console.log("Selected Model:", getData.selectedModelId);
  console.log("Available Providers:", Object.keys(getData.hasActiveKey));

  console.log("\n--- 2. Testing Switching to GPT-4o via POST /api/admin/models ---");
  const postRes = await fetch("http://localhost:3000/api/admin/models", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      selectedModelId: "gpt-4o",
      apiKeys: {
        openai: "sk-proj-test123456789"
      }
    })
  });
  const postData = await postRes.json();
  console.log("Model Updated:", postData.success, "New Model:", postData.selectedModelId);

  console.log("\n--- 3. Verifying Updated Config ---");
  const verifyRes = await fetch("http://localhost:3000/api/admin/models");
  const verifyData = await verifyRes.json();
  console.log("Verified Active Model:", verifyData.selectedModelId);
  console.log("OpenAI Masked Key:", verifyData.maskedKeys?.openai);

  // Revert back to Gemini 2.5 Flash for default testing
  await fetch("http://localhost:3000/api/admin/models", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      selectedModelId: "gemini-2.5-flash"
    })
  });
  console.log("\nReverted to default: gemini-2.5-flash");
}

testModelAPI().catch(console.error);
