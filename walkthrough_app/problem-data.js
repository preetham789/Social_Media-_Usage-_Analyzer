window.problemWalkthroughs = [
  {
    id: "two-sum",
    title: "1. Two Sum",
    difficulty: "Easy",
    category: "Array + Hash Map",
    statement:
      "Given an array of integers nums and an integer target, return the indices of the two numbers such that they add up to target. You may assume exactly one valid answer exists and you cannot use the same element twice.",
    tags: ["Array", "Hash Table", "One Pass"],
    constraints: [
      "2 <= nums.length <= 10^4",
      "-10^9 <= nums[i] <= 10^9",
      "Only one valid answer exists",
    ],
    hook:
      "Instead of rechecking old values, remember them once and ask whether the missing complement is already known.",
    examples: [
      {
        input: "nums = [2, 7, 11, 15], target = 9",
        output: "[0, 1]",
        explanation:
          "When we reach 7, the complement 2 is already stored, so the answer appears immediately.",
      },
      {
        input: "nums = [3, 2, 4], target = 6",
        output: "[1, 2]",
        explanation:
          "The algorithm stores 3, then 2, and finds the needed complement when it inspects 4.",
      },
    ],
    intuition: [
      "Brute force compares every pair, which repeats work and costs quadratic time.",
      "If we know the complement needed for the current number, the only question is whether we have seen it before.",
      "A hash map answers that question in constant average time, so one left-to-right pass is enough.",
    ],
    algorithm: [
      "Create an empty hash map called seen.",
      "Walk through the array from left to right.",
      "For each value, compute complement = target - value.",
      "If complement already exists in seen, return its stored index and the current index.",
      "Otherwise store the current value with its index and continue.",
    ],
    pseudocode: [
      "seen = {}",
      "for i, value in enumerate(nums):",
      "    complement = target - value",
      "    if complement in seen:",
      "        return [seen[complement], i]",
      "    seen[value] = i",
    ],
    complexity: {
      time: "O(n)",
      space: "O(n)",
      explanation:
        "Each number is processed once, and the hash map can grow to hold every visited value.",
    },
    dryRun: {
      label: "nums = [2, 7, 11, 15], target = 9",
      steps: [
        {
          title: "Initialize the lookup map",
          detail:
            "We start with an empty hash map so each new value can immediately check whether its complement has already appeared.",
          focusLine: 1,
          stats: [
            { label: "Current index", value: "-" },
            { label: "Need", value: "-" },
            { label: "Answer", value: "Not found" },
          ],
          state: {
            array: {
              label: "Numbers",
              items: [{ value: "2" }, { value: "7" }, { value: "11" }, { value: "15" }],
            },
            map: {
              label: "Seen values",
              entries: [],
            },
            note: "Nothing is stored yet, so every future lookup starts from a clean slate.",
          },
        },
        {
          title: "Inspect index 0",
          detail:
            "The value 2 needs 7 to reach the target. Since 7 is not in the map, store 2 with its index.",
          focusLine: 6,
          stats: [
            { label: "Current index", value: "0" },
            { label: "Need", value: "7" },
            { label: "Answer", value: "Not found" },
          ],
          state: {
            array: {
              label: "Numbers",
              items: [
                { value: "2", active: true, pointerLabels: ["i"] },
                { value: "7" },
                { value: "11" },
                { value: "15" },
              ],
            },
            map: {
              label: "Seen values",
              entries: [{ key: "2", value: "0", highlight: true }],
            },
            note: "The map now remembers where the number 2 appeared.",
          },
        },
        {
          title: "Inspect index 1",
          detail:
            "The value 7 needs 2. That complement is already in the map, so the answer is the stored index 0 and the current index 1.",
          focusLine: 5,
          stats: [
            { label: "Current index", value: "1" },
            { label: "Need", value: "2" },
            { label: "Answer", value: "[0, 1]" },
          ],
          state: {
            array: {
              label: "Numbers",
              items: [
                { value: "2", found: true, pointerLabels: ["match"] },
                { value: "7", active: true, pointerLabels: ["i"] },
                { value: "11", muted: true },
                { value: "15", muted: true },
              ],
            },
            map: {
              label: "Seen values",
              entries: [{ key: "2", value: "0", highlight: true }],
            },
            note: "Because the complement exists, the algorithm returns immediately without scanning the rest of the array.",
          },
        },
      ],
    },
  },
  {
    id: "valid-parentheses",
    title: "20. Valid Parentheses",
    difficulty: "Easy",
    category: "Stack",
    statement:
      "Given a string s containing just the characters (), {}, and [], determine if the input string is valid. Every closing bracket must close the most recent unmatched opening bracket of the same type.",
    tags: ["Stack", "String", "Matching"],
    constraints: [
      "1 <= s.length <= 10^4",
      "s contains only bracket characters",
      "Closing order must match opening order",
    ],
    hook:
      "Only the most recent opening bracket matters, which is exactly what a stack is built to track.",
    examples: [
      {
        input: 's = "()[]{}"',
        output: "true",
        explanation:
          "Every closing bracket matches the latest compatible opening bracket on the stack.",
      },
      {
        input: 's = "(]"',
        output: "false",
        explanation:
          "The closing bracket ] does not match the opening bracket ( waiting on the top of the stack.",
      },
    ],
    intuition: [
      "The only opening bracket a closing bracket can legally match is the most recent unmatched one.",
      "That makes the problem last-in, first-out, which is the natural behavior of a stack.",
      "Push openings, verify closings against the top, and finish with an empty stack for a valid string.",
    ],
    algorithm: [
      "Create an empty stack and a map from closing brackets to their matching opening brackets.",
      "Scan the string from left to right.",
      "Push every opening bracket onto the stack.",
      "For a closing bracket, the stack must be non-empty and its top must match the expected opening bracket.",
      "Pop matched pairs and return true only if the stack is empty at the end.",
    ],
    pseudocode: [
      "stack = []",
      "pairs = {')': '(', ']': '[', '}': '{'}",
      "for char in s:",
      "    if char in '([{':",
      "        stack.append(char)",
      "    elif not stack or stack[-1] != pairs[char]:",
      "        return False",
      "    else:",
      "        stack.pop()",
      "return not stack",
    ],
    complexity: {
      time: "O(n)",
      space: "O(n)",
      explanation:
        "Each bracket is pushed or popped at most once, and the stack can hold every opening bracket in the worst case.",
    },
    dryRun: {
      label: 's = "({[]})"',
      steps: [
        {
          title: "Start with an empty stack",
          detail:
            "Before reading any characters, there are no unmatched opening brackets waiting to be closed.",
          focusLine: 1,
          stats: [
            { label: "Current char", value: "-" },
            { label: "Stack top", value: "Empty" },
            { label: "Status", value: "Scanning" },
          ],
          state: {
            array: {
              label: "Characters",
              items: [
                { value: "(" },
                { value: "{" },
                { value: "[" },
                { value: "]" },
                { value: "}" },
                { value: ")" },
              ],
            },
            stack: {
              label: "Stack",
              items: [],
            },
            note: "The stack will store only opening brackets.",
          },
        },
        {
          title: "Push opening brackets",
          detail:
            "We read (, then {, then [. Each opening bracket is pushed because it may need to be matched later.",
          focusLine: 5,
          stats: [
            { label: "Current char", value: "[" },
            { label: "Stack top", value: "[" },
            { label: "Status", value: "Push openings" },
          ],
          state: {
            array: {
              label: "Characters",
              items: [
                { value: "(", visited: true },
                { value: "{", visited: true },
                { value: "[", active: true, pointerLabels: ["read"] },
                { value: "]" },
                { value: "}" },
                { value: ")" },
              ],
            },
            stack: {
              label: "Stack",
              items: [{ value: "(" }, { value: "{" }, { value: "[", active: true }],
            },
            note: "The top of the stack is always the next bracket that must be closed correctly.",
          },
        },
        {
          title: "Match ] with [",
          detail:
            "The closing bracket ] expects [. That is exactly what sits on top of the stack, so we pop it.",
          focusLine: 9,
          stats: [
            { label: "Current char", value: "]" },
            { label: "Stack top", value: "[" },
            { label: "Status", value: "Pop match" },
          ],
          state: {
            array: {
              label: "Characters",
              items: [
                { value: "(", visited: true },
                { value: "{", visited: true },
                { value: "[", found: true },
                { value: "]", active: true, pointerLabels: ["read"] },
                { value: "}" },
                { value: ")" },
              ],
            },
            stack: {
              label: "Stack",
              items: [{ value: "(" }, { value: "{", active: true }],
            },
            note: "A correct closing bracket removes the most recent unmatched opening bracket.",
          },
        },
        {
          title: "Match } with {",
          detail:
            "The next closing bracket is }. It matches the new top of the stack, so we pop again.",
          focusLine: 9,
          stats: [
            { label: "Current char", value: "}" },
            { label: "Stack top", value: "{" },
            { label: "Status", value: "Pop match" },
          ],
          state: {
            array: {
              label: "Characters",
              items: [
                { value: "(", visited: true },
                { value: "{", found: true },
                { value: "[", found: true },
                { value: "]", visited: true },
                { value: "}", active: true, pointerLabels: ["read"] },
                { value: ")" },
              ],
            },
            stack: {
              label: "Stack",
              items: [{ value: "(", active: true }],
            },
            note: "The stack shrinks as matched pairs close in reverse order.",
          },
        },
        {
          title: "Match ) with (",
          detail:
            "The final closing bracket ) matches the last remaining opening bracket (. The stack becomes empty, so the string is valid.",
          focusLine: 10,
          stats: [
            { label: "Current char", value: ")" },
            { label: "Stack top", value: "(" },
            { label: "Status", value: "Valid" },
          ],
          state: {
            array: {
              label: "Characters",
              items: [
                { value: "(", found: true },
                { value: "{", found: true },
                { value: "[", found: true },
                { value: "]", visited: true },
                { value: "}", visited: true },
                { value: ")", active: true, pointerLabels: ["read"] },
              ],
            },
            stack: {
              label: "Stack",
              items: [],
            },
            note: "An empty stack after the full scan means every opening bracket found its correct closing partner.",
          },
        },
      ],
    },
  },
  {
    id: "binary-search",
    title: "704. Binary Search",
    difficulty: "Easy",
    category: "Binary Search",
    statement:
      "Given a sorted array of integers nums and an integer target, return the index of target if it exists. Otherwise, return -1.",
    tags: ["Binary Search", "Sorted Array", "Pointers"],
    constraints: [
      "1 <= nums.length <= 10^4",
      "nums is sorted in ascending order",
      "All values in nums are unique",
    ],
    hook:
      "Because the array is sorted, each comparison can eliminate half of the remaining search space.",
    examples: [
      {
        input: "nums = [-1, 0, 3, 5, 9, 12], target = 9",
        output: "4",
        explanation:
          "After comparing the middle value 3 with 9, the search jumps to the right half and finds 9 at index 4.",
      },
      {
        input: "nums = [-1, 0, 3, 5, 9, 12], target = 2",
        output: "-1",
        explanation:
          "Each comparison rules out half of the array until the search interval disappears.",
      },
    ],
    intuition: [
      "A sorted array gives structure: everything left of the midpoint is smaller, and everything right is larger.",
      "One midpoint comparison tells us which half can never contain the target.",
      "Repeating that cut shrinks the active search interval exponentially fast.",
    ],
    algorithm: [
      "Initialize two pointers: left at the start and right at the end.",
      "While left is not greater than right, compute the midpoint.",
      "If nums[mid] equals target, return mid.",
      "If nums[mid] is smaller than target, move left to mid + 1.",
      "Otherwise move right to mid - 1 and continue.",
    ],
    pseudocode: [
      "left = 0",
      "right = len(nums) - 1",
      "while left <= right:",
      "    mid = (left + right) // 2",
      "    if nums[mid] == target:",
      "        return mid",
      "    if nums[mid] < target:",
      "        left = mid + 1",
      "    else:",
      "        right = mid - 1",
      "return -1",
    ],
    complexity: {
      time: "O(log n)",
      space: "O(1)",
      explanation:
        "Each iteration cuts the remaining range roughly in half, and only a few integer variables are stored.",
    },
    dryRun: {
      label: "nums = [-1, 0, 3, 5, 9, 12], target = 9",
      steps: [
        {
          title: "Initialize the search window",
          detail:
            "The active search space starts as the full array, so left points at the first index and right points at the last.",
          focusLine: 2,
          stats: [
            { label: "Left", value: "0" },
            { label: "Right", value: "5" },
            { label: "Mid", value: "-" },
          ],
          state: {
            array: {
              label: "Sorted array",
              items: [
                { value: "-1", pointerLabels: ["L"] },
                { value: "0" },
                { value: "3" },
                { value: "5" },
                { value: "9" },
                { value: "12", pointerLabels: ["R"] },
              ],
            },
            note: "Every index between left and right is still a valid candidate.",
          },
        },
        {
          title: "Check the midpoint",
          detail:
            "Mid becomes index 2. Since nums[2] is 3 and 3 is smaller than 9, everything at or left of index 2 can be discarded.",
          focusLine: 8,
          stats: [
            { label: "Left", value: "0" },
            { label: "Right", value: "5" },
            { label: "Mid", value: "2" },
          ],
          state: {
            array: {
              label: "Sorted array",
              items: [
                { value: "-1", muted: true, pointerLabels: ["L"] },
                { value: "0", muted: true },
                { value: "3", active: true, pointerLabels: ["M"] },
                { value: "5" },
                { value: "9" },
                { value: "12", pointerLabels: ["R"] },
              ],
            },
            note: "Because the midpoint is too small, the next search interval starts just to its right.",
          },
        },
        {
          title: "Shift the left pointer",
          detail:
            "We move left to index 3. The active range is now [3, 5], which cuts away half the array.",
          focusLine: 3,
          stats: [
            { label: "Left", value: "3" },
            { label: "Right", value: "5" },
            { label: "Mid", value: "-" },
          ],
          state: {
            array: {
              label: "Sorted array",
              items: [
                { value: "-1", muted: true },
                { value: "0", muted: true },
                { value: "3", muted: true },
                { value: "5", pointerLabels: ["L"] },
                { value: "9" },
                { value: "12", pointerLabels: ["R"] },
              ],
            },
            note: "Only indices inside the narrowed window are still in play.",
          },
        },
        {
          title: "Find the target",
          detail:
            "With left = 3 and right = 5, mid becomes 4. nums[4] is 9, so the target is found and the search stops.",
          focusLine: 6,
          stats: [
            { label: "Left", value: "3" },
            { label: "Right", value: "5" },
            { label: "Mid", value: "4" },
          ],
          state: {
            array: {
              label: "Sorted array",
              items: [
                { value: "-1", muted: true },
                { value: "0", muted: true },
                { value: "3", muted: true },
                { value: "5", pointerLabels: ["L"] },
                { value: "9", found: true, pointerLabels: ["M"] },
                { value: "12", pointerLabels: ["R"] },
              ],
            },
            note: "The midpoint hit the target, so index 4 is the final answer.",
          },
        },
      ],
    },
  },
];
