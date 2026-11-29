async function testRunnerHTML() {
  // Test 1: Fetch default screener HTML
  const res1 = await fetch('http://localhost:3000/screen/product-design-thinking-survey?name=Taylor+Candidate');
  const html1 = await res1.text();
  console.log('Test 1 (Default screener status):', res1.status);
  console.log('Has Modality Selector text:', html1.includes('Interview Modality Preference'));
  console.log('Has Voice option:', html1.includes('Voice Interview'));
  console.log('Has Text option:', html1.includes('Text Chat'));

  // Test 2: Fetch with mode=voice
  const res2 = await fetch('http://localhost:3000/screen/product-design-thinking-survey?name=Taylor+Candidate&mode=voice');
  const html2 = await res2.text();
  console.log('Test 2 (mode=voice status):', res2.status);

  // Test 3: Fetch with mode=text
  const res3 = await fetch('http://localhost:3000/screen/product-design-thinking-survey?name=Taylor+Candidate&mode=text');
  const html3 = await res3.text();
  console.log('Test 3 (mode=text status):', res3.status);

  // Test 4: Fetch Owner Studio
  const res4 = await fetch('http://localhost:3000/owner');
  const html4 = await res4.text();
  console.log('Test 4 (Owner Studio status):', res4.status);
  console.log('Owner has Voice link option:', html4.includes('Voice Interview Link'));
  console.log('Owner has Text link option:', html4.includes('Text Chat Link'));
}

testRunnerHTML().catch(console.error);

