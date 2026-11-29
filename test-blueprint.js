async function test() {
  const res = await fetch('http://localhost:3000/api/owner/generate-blueprint', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      domainCategory: 'Product Development / Design Thinking Survey',
      audienceType: 'UX Designers',
      objective: 'Discover bottlenecks'
    })
  });
  const data = await res.json();
  console.log('Criteria:', data.insight_criteria?.length, 'Gatekeeper:', data.stage_1_gatekeeper?.length);
  console.log('Title:', data.title);
}
test();
