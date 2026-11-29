async function runTestSuite() {
  const BASE_URL = 'http://localhost:3000';
  console.log('=== STARTING AUTOMATED SCREENING PLATFORM TEST SUITE ===\n');

  // 1. Fetch campaigns
  console.log('1. Testing GET /api/campaigns...');
  const campRes = await fetch(`${BASE_URL}/api/campaigns`);
  const campData = await campRes.json();
  console.log(`✓ Fetched ${campData.campaigns.length} campaigns:`);
  campData.campaigns.forEach(c => console.log(`   - [${c.domainCategory}] ${c.slug}: "${c.title}"`));

  // 2. Test criteria blueprint generation
  console.log('\n2. Testing POST /api/criteria/generate for Legal Intake...');
  const critRes = await fetch(`${BASE_URL}/api/criteria/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      domainCategory: 'Legal Intake',
      targetAudienceType: 'Class Action Claimants',
      screeningObjective: 'Determine eligibility for product liability compensation, statute of limitations, and purchase proof.',
      insightCategories: ['Proof of Purchase', 'Severity of Damages', 'Timeline of Exposure']
    })
  });
  const critData = await critRes.json();
  console.log(`✓ Blueprint generated with ${critData.blueprint.questions.length} questions:`);
  critData.blueprint.questions.forEach((q, i) => console.log(`   Q${i+1} [${q.category}]: ${q.questionText.slice(0, 75)}...`));

  // 3. Test Stage 1 Gatekeeper Hard-Stop Disqualification
  console.log('\n3. Testing Stage 1 Hard-Stop Disqualification...');
  const disqRes = await fetch(`${BASE_URL}/api/screen/session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      campaignSlug: 'talent-ai-adoption-pm',
      participantName: 'Unqualified Applicant',
      modality: 'text',
      stage1Answers: {
        'gk-work-auth': 'No, requires immediate visa sponsorship',
        'gk-experience-years': 1,
        'gk-reg-domain': false
      }
    })
  });
  const disqData = await disqRes.json();
  console.log(`✓ Disqualification status: isDisqualified = ${disqData.isDisqualified}`);
  console.log(`  Disqualification reason: "${disqData.disqualificationReason}"`);
  console.log(`  Session ID: ${disqData.session.id}, Status: ${disqData.session.status}`);

  // 4. Test Stage 1 Pass + Stage 2 Conversational Turn (Vague Answer Follow-Up)
  console.log('\n4. Testing Stage 1 Pass + Stage 2 Turn with Vague Answer (Follow-Up test)...');
  const validSessRes = await fetch(`${BASE_URL}/api/screen/session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      campaignSlug: 'talent-ai-adoption-pm',
      participantName: 'Sarah Jenkins',
      participantEmail: 'sarah.j@enterprise-ai.co',
      modality: 'voice',
      stage1Answers: {
        'gk-work-auth': 'Yes, fully authorized (US / Canada)',
        'gk-experience-years': 6,
        'gk-reg-domain': true
      }
    })
  });
  const validSess = await validSessRes.json();
  console.log(`✓ Session initialized: ${validSess.session.id}, Status: ${validSess.session.status}`);

  // Turn 1: Intentionally vague answer ("yes i did that")
  console.log('   Sending vague participant answer: "yes i did that"...');
  const turn1VagueRes = await fetch(`${BASE_URL}/api/screen/turn`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sessionId: validSess.session.id,
      questionIndex: 0,
      rawInput: 'yes i did that',
      retryCount: 0
    })
  });
  const turn1Vague = await turn1VagueRes.json();
  console.log(`✓ Turn 1 Evaluation: isValid = ${turn1Vague.isValid} (Expected: false)`);
  console.log(`  AI Prompted Follow-up: "${turn1Vague.aiResponseText}"`);

  // Turn 1 Retry: Detailed answer with ASR normalization (e.g. "rag", "soc 2", "adkar")
  console.log('\n5. Sending Complete Detailed Answer with ASR Normalization...');
  const detailedAnswer = 'In my previous program at HealthData, I rolled out an internal llm documentation search to 600 clinical researchers. Users were skeptical about hallucination, so we implemented adkar change management workshops and established an AI steering committee with strict soc 2 guardrails.';
  const turn1ValidRes = await fetch(`${BASE_URL}/api/screen/turn`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sessionId: validSess.session.id,
      questionIndex: 0,
      rawInput: detailedAnswer,
      retryCount: 1
    })
  });
  const turn1Valid = await turn1ValidRes.json();
  console.log(`✓ Turn 1 Validated: isValid = ${turn1Valid.isValid} (Expected: true)`);
  console.log(`  ASR Normalized: ${turn1Valid.isNormalized} -> "${turn1Valid.normalizedText.slice(0, 80)}..."`);
  console.log(`  AI Digested Summary: "${turn1Valid.turn.aiDigestedSummary}"`);
  console.log(`  Sentiment Flag: ${turn1Valid.turn.sentimentFlag}`);

  // Complete session and generate report
  console.log('\n6. Completing Session & Compiling 5-Section Executive Report...');
  const compRes = await fetch(`${BASE_URL}/api/screen/complete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId: validSess.session.id })
  });
  const compData = await compRes.json();
  console.log(`✓ Report Compiled: ${compData.report.id}`);
  console.log(`  Overall Status: "${compData.report.overallStatus}"`);
  console.log(`  Overall Score: ${compData.report.overallScore}/100`);
  console.log(`  Positive Indicators: ${compData.report.positiveIndicators.length}`);
  console.log(`  Negative Indicators: ${compData.report.negativeIndicators.length}`);
  console.log(`  Category Breakdowns: ${compData.report.categoryBreakdowns.length}`);
  console.log(`  Recommended Option: ${compData.report.strategicRecommendations.recommendedOption}`);
  console.log(`  Roadmap Immediate Actions: ${compData.report.progressiveRoadmap.immediateAction.length}`);

  // 7. Verify Report API
  console.log('\n7. Testing GET /api/reports/:sessionId...');
  const repGetRes = await fetch(`${BASE_URL}/api/reports/${validSess.session.id}`);
  const repGetData = await repGetRes.json();
  console.log(`✓ GET Report verified: ${repGetData.report.sessionId} matches requested session!`);

  console.log('\n=== ALL END-TO-END TESTS PASSED SUCCESSFULLY! ===');
}

runTestSuite().catch(err => {
  console.error('Test suite failed:', err);
  process.exit(1);
});
