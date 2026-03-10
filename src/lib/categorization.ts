const CATEGORY_RULES: Array<{ match: RegExp; category: string }> = [
  { match: /starbucks|coffee|cafe/i, category: "Food & Drink" },
  { match: /uber|lyft|metro|fuel|gas/i, category: "Transport" },
  { match: /netflix|spotify|apple\s?tv|prime|subscription/i, category: "Subscriptions" },
  { match: /rent|mortgage|landlord/i, category: "Housing" },
  { match: /salary|payroll|bonus/i, category: "Salary" },
  { match: /amazon|mall|store|shop/i, category: "Shopping" },
  { match: /hospital|clinic|pharmacy|medicine/i, category: "Healthcare" },
  { match: /electric|water|internet|utility/i, category: "Utilities" },
  { match: /flight|airbnb|hotel|travel/i, category: "Travel" },
];

export function autoCategorize(description: string): string {
  const normalized = description.trim();

  for (const rule of CATEGORY_RULES) {
    if (rule.match.test(normalized)) {
      return rule.category;
    }
  }

  return "Misc";
}
