async function verifyVoiceTurnAndReport() {
  console.log("--- 1. Testing Voice Turn Evaluation ---");
  const turnRes = await fetch("http://localhost:3000/api/screen/turn", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      domainCategory: "Product Development / Design Thinking Survey",
      audienceType: "UX / Product Designers",
      objective: "Identify workflow bottlenecks",
      agentPersona: { name: "Maya", tone: "Empathetic", greeting: "Hello" },
      question: {
        id: "dt_q1_pain_point",
        insight_category: "Workflow Friction & Pain Resonance",
        question: "Where do the biggest communication delays or misalignments occur when transitioning designs to engineering?",
        validation_rule: "Must cite specific handoff friction, tools used, or team members involved.",
        positive_signals: ["Cites specific handoff friction between Figma and Jira"],
        negative_signals: ["Vague response"],
        maxPoints: 25
      },
      userInput: "Our biggest friction is handoff from Figma to Jira stories where engineering misses edge cases.",
      asrNormalizationMap: { "fig jam": "FigJam", "linear app": "Linear" }
    })
  });

  const turnData = await turnRes.json();
  console.log("Turn Validated:", turnData.is_valid);
  console.log("Points Awarded:", turnData.points_awarded, "/", 25);
  console.log("Assistant Reply:", turnData.assistant_reply);
  console.log("Digested Summary:", turnData.digested_summary);

  console.log("\n--- 2. Testing Report Generation from Voice Discussion ---");
  const reportRes = await fetch("http://localhost:3000/api/report/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      sessionId: `sess_voice_test_${Date.now()}`,
      candidateName: "Taylor Candidate",
      candidateRole: "UX Lead",
      campaign: {
        campaign_id: "camp_design_thinking_discovery",
        slug: "product-design-thinking-survey",
        domain_category: "Product Development / Design Thinking Survey",
        audience_type: "UX / Product Designers",
        title: "AI Product Development & Design Thinking Discovery Survey",
        objective: "Identify workflow bottlenecks and feature demand",
        total_max_points: 100,
        insight_criteria: [
          {
            id: "dt_q1_pain_point",
            insight_category: "Workflow Friction & Pain Resonance",
            question: "Where do the biggest communication delays or misalignments occur?",
            isMandatory: true,
            maxPoints: 25
          }
        ]
      },
      gatekeeperPassed: true,
      gatekeeperResponses: { role: "UX Designer", hours: "15+" },
      digestedTurns: [
        {
          turnIndex: 1,
          questionId: "dt_q1_pain_point",
          insightCategory: "Workflow Friction & Pain Resonance",
          questionText: "Where do the biggest communication delays or misalignments occur?",
          rawInput: "Our biggest friction is handoff from Figma to Jira stories where engineering misses edge cases.",
          normalizedInput: "Our biggest friction is handoff from Figma to Jira stories where engineering misses edge cases.",
          appliedCorrections: [],
          digestedSummary: "Identified handoff gaps between Figma specs and Jira tickets leading to missed engineering edge cases.",
          extractedEntities: ["Figma", "Jira", "edge cases"],
          sentimentFlag: "POSITIVE",
          pointsAwarded: 24,
          maxPoints: 25,
          scoringExplanation: "Deeply articulated handoff friction between design and sprint tickets (+24/25 pts).",
          isMandatory: true
        }
      ]
    })
  });

  const rep = await reportRes.json();
  console.log("Report Generated Successfully:", !!rep.sessionId);
  console.log("Verdict:", rep.verdict_status);
  console.log("AI Model Rating:", rep.overall_score, "/ 100");
  console.log("Total Points:", rep.totalPointsEarned, "/", rep.totalPointsPossible, `(${rep.pointsPercentage}%)`);
  console.log("Executive Summary:", rep.executive_summary?.slice(0, 120) + "...");
}

verifyVoiceTurnAndReport().catch(console.error);
