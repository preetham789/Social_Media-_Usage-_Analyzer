(function () {
  function slugify(value) {
    return String(value)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function normalizeTitle(value) {
    return String(value)
      .toLowerCase()
      .replace(/^\d+\.\s*/, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  function makeCatalogProblem(entry) {
    const categoryLabel = entry.categories.join(" + ");
    const tagList = [...entry.categories, "Imported PDF", "Needs Details"];

    return {
      id: `catalog-${slugify(entry.title)}`,
      title: entry.title,
      difficulty: "Catalog",
      category: categoryLabel,
      statement:
        `This entry was imported from the attached PDF catalog. The PDF includes the title "${entry.title}" and the pattern "${categoryLabel}", but it does not include the full problem statement, examples, or an official solution walkthrough.`,
      tags: tagList,
      hook:
        `Use ${entry.title} as a walkthrough seed. Add the real prompt, examples, and dry run details to turn this imported catalog entry into a true animated explainer.`,
      examples: [
        {
          input: "Prompt not included in PDF",
          output: "Add a real example",
          explanation:
            `The PDF only lists ${entry.title} under ${categoryLabel}. Replace this placeholder with a concrete example from your own notes.`,
        },
      ],
      intuition: [
        `Pattern category: ${categoryLabel}.`,
        "The attached PDF acts as a study list, not a full problem bank.",
        "Use this imported shell to draft your own explanation before exporting a polished walkthrough video.",
      ],
      algorithm: [
        "Read the full prompt and identify the exact input and output contract.",
        `Confirm why the problem belongs to the ${categoryLabel} pattern.`,
        "Draft the optimal algorithm and test it against concrete examples.",
        "Replace the placeholder pseudocode and dry run with the real solution steps.",
      ],
      pseudocode: [
        "read_full_problem()",
        "identify_pattern()",
        "derive_optimal_solution()",
        "verify_with_examples()",
        "return_answer()",
      ],
      complexity: {
        time: "TBD",
        space: "TBD",
        explanation:
          `The PDF does not include the final algorithm for ${entry.title}, so time and space complexity depend on the solution you add.`,
      },
      dryRun: {
        label: `Imported from PDF catalog: ${entry.title}`,
        steps: [
          {
            title: "Imported title and pattern",
            detail:
              `The PDF provided the problem title "${entry.title}" and grouped it under ${categoryLabel}.`,
            focusLine: 1,
            stats: [
              { label: "Source", value: "PDF catalog" },
              { label: "Pattern", value: categoryLabel },
              { label: "Status", value: "Needs details" },
            ],
            state: {
              note:
                "This imported entry is a scaffold. Add the real problem statement, examples, and algorithm to generate a full explanation video.",
            },
          },
          {
            title: "Replace placeholders",
            detail:
              "Swap the placeholder text with your own prompt, examples, intuition, pseudocode, and dry run frames.",
            focusLine: 3,
            stats: [
              { label: "Examples", value: "Missing" },
              { label: "Solution", value: "Missing" },
              { label: "Export", value: "Scaffold only" },
            ],
            state: {
              note:
                "Once you replace the placeholders, the same walkthrough and video export flow can be used for this imported problem.",
            },
          },
        ],
      },
      catalogOnly: true,
      source: {
        type: "pdf_catalog",
        file: "ultimate_75_coding_interview_questions.pdf",
        categories: entry.categories,
      },
    };
  }

  const importedCatalog = [
  {
    "title": "Two Sum",
    "categories": [
      "Hash Map / Array Problems"
    ]
  },
  {
    "title": "Contains Duplicate",
    "categories": [
      "Hash Map / Array Problems"
    ]
  },
  {
    "title": "Valid Anagram",
    "categories": [
      "Hash Map / Array Problems"
    ]
  },
  {
    "title": "Group Anagrams",
    "categories": [
      "Hash Map / Array Problems"
    ]
  },
  {
    "title": "Top K Frequent Elements",
    "categories": [
      "Hash Map / Array Problems",
      "Heap / Priority Queue"
    ]
  },
  {
    "title": "Product of Array Except Self",
    "categories": [
      "Hash Map / Array Problems"
    ]
  },
  {
    "title": "Longest Consecutive Sequence",
    "categories": [
      "Hash Map / Array Problems"
    ]
  },
  {
    "title": "Longest Substring Without Repeating Characters",
    "categories": [
      "Sliding Window"
    ]
  },
  {
    "title": "Longest Repeating Character Replacement",
    "categories": [
      "Sliding Window"
    ]
  },
  {
    "title": "Permutation in String",
    "categories": [
      "Sliding Window"
    ]
  },
  {
    "title": "Minimum Window Substring",
    "categories": [
      "Sliding Window"
    ]
  },
  {
    "title": "Maximum Sum Subarray of Size K",
    "categories": [
      "Sliding Window"
    ]
  },
  {
    "title": "Valid Palindrome",
    "categories": [
      "Two Pointers"
    ]
  },
  {
    "title": "Two Sum II (Sorted Array)",
    "categories": [
      "Two Pointers"
    ]
  },
  {
    "title": "3Sum",
    "categories": [
      "Two Pointers"
    ]
  },
  {
    "title": "Container With Most Water",
    "categories": [
      "Two Pointers"
    ]
  },
  {
    "title": "Trapping Rain Water",
    "categories": [
      "Two Pointers"
    ]
  },
  {
    "title": "Binary Search",
    "categories": [
      "Binary Search"
    ]
  },
  {
    "title": "Search in Rotated Sorted Array",
    "categories": [
      "Binary Search"
    ]
  },
  {
    "title": "Find Minimum in Rotated Sorted Array",
    "categories": [
      "Binary Search"
    ]
  },
  {
    "title": "Search a 2D Matrix",
    "categories": [
      "Binary Search"
    ]
  },
  {
    "title": "Koko Eating Bananas",
    "categories": [
      "Binary Search"
    ]
  },
  {
    "title": "Valid Parentheses",
    "categories": [
      "Stack"
    ]
  },
  {
    "title": "Min Stack",
    "categories": [
      "Stack"
    ]
  },
  {
    "title": "Evaluate Reverse Polish Notation",
    "categories": [
      "Stack"
    ]
  },
  {
    "title": "Daily Temperatures",
    "categories": [
      "Stack"
    ]
  },
  {
    "title": "Largest Rectangle in Histogram",
    "categories": [
      "Stack"
    ]
  },
  {
    "title": "Reverse Linked List",
    "categories": [
      "Linked List"
    ]
  },
  {
    "title": "Merge Two Sorted Lists",
    "categories": [
      "Linked List"
    ]
  },
  {
    "title": "Reorder List",
    "categories": [
      "Linked List"
    ]
  },
  {
    "title": "Remove Nth Node From End",
    "categories": [
      "Linked List"
    ]
  },
  {
    "title": "Linked List Cycle",
    "categories": [
      "Linked List"
    ]
  },
  {
    "title": "Add Two Numbers",
    "categories": [
      "Linked List"
    ]
  },
  {
    "title": "Invert Binary Tree",
    "categories": [
      "Trees"
    ]
  },
  {
    "title": "Maximum Depth of Binary Tree",
    "categories": [
      "Trees"
    ]
  },
  {
    "title": "Diameter of Binary Tree",
    "categories": [
      "Trees"
    ]
  },
  {
    "title": "Balanced Binary Tree",
    "categories": [
      "Trees"
    ]
  },
  {
    "title": "Binary Tree Level Order Traversal",
    "categories": [
      "Trees"
    ]
  },
  {
    "title": "Lowest Common Ancestor of BST",
    "categories": [
      "Trees"
    ]
  },
  {
    "title": "Kth Largest Element in Array",
    "categories": [
      "Heap / Priority Queue"
    ]
  },
  {
    "title": "Find Median from Data Stream",
    "categories": [
      "Heap / Priority Queue"
    ]
  },
  {
    "title": "Merge K Sorted Lists",
    "categories": [
      "Heap / Priority Queue"
    ]
  },
  {
    "title": "Climbing Stairs",
    "categories": [
      "Dynamic Programming"
    ]
  },
  {
    "title": "House Robber",
    "categories": [
      "Dynamic Programming"
    ]
  },
  {
    "title": "House Robber II",
    "categories": [
      "Dynamic Programming"
    ]
  },
  {
    "title": "Longest Increasing Subsequence",
    "categories": [
      "Dynamic Programming"
    ]
  },
  {
    "title": "Longest Common Subsequence",
    "categories": [
      "Dynamic Programming"
    ]
  },
  {
    "title": "Word Break",
    "categories": [
      "Dynamic Programming"
    ]
  },
  {
    "title": "Coin Change",
    "categories": [
      "Dynamic Programming"
    ]
  },
  {
    "title": "Maximum Product Subarray",
    "categories": [
      "Dynamic Programming"
    ]
  },
  {
    "title": "Number of Islands",
    "categories": [
      "Graphs"
    ]
  },
  {
    "title": "Clone Graph",
    "categories": [
      "Graphs"
    ]
  },
  {
    "title": "Pacific Atlantic Water Flow",
    "categories": [
      "Graphs"
    ]
  },
  {
    "title": "Course Schedule",
    "categories": [
      "Graphs"
    ]
  },
  {
    "title": "Graph Valid Tree",
    "categories": [
      "Graphs"
    ]
  },
  {
    "title": "Network Delay Time",
    "categories": [
      "Graphs"
    ]
  }
];
  const existingProblems = Array.isArray(window.problemWalkthroughs) ? window.problemWalkthroughs : [];
  const existingTitles = new Set(existingProblems.map((problem) => normalizeTitle(problem.title)));
  const catalogProblems = importedCatalog
    .filter((entry) => !existingTitles.has(normalizeTitle(entry.title)))
    .map(makeCatalogProblem);

  window.importedCatalogMeta = {
    sourceFile: "ultimate_75_coding_interview_questions.pdf",
    extractedCategoryCount: 10,
    extractedQuestionCount: 57,
    uniqueProblemCount: importedCatalog.length,
  };

  window.problemWalkthroughs = [...existingProblems, ...catalogProblems];
})();
