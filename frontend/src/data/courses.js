// Mock course catalog. Replace with API data when the backend is added.

const chapter = (n, title, summary, body, points, code = null) => ({
  id: `ch-${n}`,
  title,
  summary,
  body,
  points,
  code,
});

export const courses = [
  {
    id: 'mongodb-fundamentals',
    title: 'MongoDB Fundamentals',
    description:
      'Learn how document databases work and how to store, query, and update data with MongoDB.',
    category: 'Databases',
    difficulty: 'Beginner',
    instructor: 'Dr. Maya Patel',
    chapters: [
      chapter(
        1,
        'What is MongoDB?',
        'Meet document databases and see how they differ from tables.',
        [
          'MongoDB is a document database. Instead of rows in tables, it stores data as flexible JSON-like documents that are grouped into collections.',
          'Because documents look like the objects in your application code, you spend less time translating between your data and your database. You can also change the shape of your data as your app grows.',
        ],
        [
          'Documents are stored in BSON, a binary form of JSON',
          'A collection is a group of related documents',
          'Documents in one collection can have different fields',
        ],
        `{
  "name": "Ava",
  "role": "student",
  "courses": ["MongoDB", "JavaScript"]
}`
      ),
      chapter(
        2,
        'Documents and Collections',
        'Learn how data is structured and identified.',
        [
          'Every document has a unique _id field. MongoDB adds one for you if you do not provide it, so each document can be found again later.',
          'Fields can hold strings, numbers, dates, arrays, and even other documents. Nesting related data inside one document is a common way to avoid extra lookups.',
        ],
        [
          '_id is the unique identifier of a document',
          'Arrays and nested documents keep related data together',
          'Databases hold collections, and collections hold documents',
        ],
        `{
  _id: ObjectId("..."),
  title: "Intro to MongoDB",
  author: { name: "Dr. Patel" },
  tags: ["database", "nosql"]
}`
      ),
      chapter(
        3,
        'CRUD Operations',
        'Create, read, update, and delete documents.',
        [
          'CRUD stands for create, read, update, and delete. These four operations cover most of what an application does with its data.',
          'Use insertOne to add a document, find to read documents, updateOne with $set to change fields, and deleteOne to remove a document.',
        ],
        [
          'insertOne adds a single document',
          'find reads documents that match a filter',
          'updateOne changes fields, and deleteOne removes a document',
        ],
        `db.students.insertOne({ name: "Ava", level: 1 })
db.students.find({ name: "Ava" })
db.students.updateOne({ name: "Ava" }, { $set: { level: 2 } })
db.students.deleteOne({ name: "Ava" })`
      ),
      chapter(
        4,
        'Querying and Filtering',
        'Find exactly the documents you need.',
        [
          'Query filters describe which documents to return. Operators such as $gt, $lt, and $in let you compare values and match lists.',
          'You can also shape the output. Projection chooses which fields to return, while sort and limit control order and size.',
        ],
        [
          '$gt and $lt compare numbers and dates',
          'Projection returns only the fields you ask for',
          'sort and limit control order and result size',
        ],
        `db.students
  .find({ level: { $gt: 1 } }, { name: 1, level: 1 })
  .sort({ level: -1 })
  .limit(5)`
      ),
      chapter(
        5,
        'Indexes and Aggregation',
        'Speed up queries and summarize data.',
        [
          'An index is a lookup structure that lets MongoDB find documents without scanning the whole collection. Add indexes to fields you search or sort by often.',
          'The aggregation pipeline processes documents in stages, such as $match to filter and $group to summarize. It is the tool for reports and totals.',
        ],
        [
          'Indexes speed up reads but add a little cost to writes',
          'Aggregation runs documents through a series of stages',
          '$match filters and $group summarizes',
        ],
        `db.students.createIndex({ email: 1 })

db.attempts.aggregate([
  { $match: { passed: true } },
  { $group: { _id: "$courseId", total: { $sum: 1 } } }
])`
      ),
    ],
  },

  {
    id: 'javascript-essentials',
    title: 'JavaScript Essentials',
    description:
      'Build a solid base in JavaScript: variables, functions, arrays, objects, and working with the page.',
    category: 'Web Development',
    difficulty: 'Beginner',
    instructor: 'James Carter',
    chapters: [
      chapter(
        1,
        'Variables and Data Types',
        'Store values and understand the basic types.',
        [
          'Variables store values you want to use later. Use let for values that change and const for values that should not be reassigned.',
          'JavaScript has primitive types such as string, number, and boolean. The typeof operator tells you which type a value has.',
        ],
        [
          'Prefer const, and use let when a value must change',
          'Common types: string, number, boolean, null, undefined',
          'typeof returns the type of a value as a string',
        ],
        `const course = "JavaScript";
let chapter = 1;
chapter = chapter + 1;

console.log(typeof course); // "string"`
      ),
      chapter(
        2,
        'Control Flow',
        'Make decisions and repeat work with conditions and loops.',
        [
          'Control flow decides which code runs. Use if and else to branch, and loops such as for and while to repeat work.',
          'Comparisons produce true or false. Use === to compare both value and type, which avoids surprising results from type conversion.',
        ],
        [
          'if / else chooses between paths',
          'for and while repeat code',
          '=== compares value and type, so prefer it over ==',
        ],
        `for (let i = 1; i <= 3; i++) {
  if (i === 2) {
    console.log("Two!");
  } else {
    console.log(i);
  }
}`
      ),
      chapter(
        3,
        'Functions',
        'Write reusable blocks of code.',
        [
          'A function is a reusable block of code. It takes inputs called parameters and can return a result.',
          'Arrow functions give a shorter syntax and are common for small callbacks. Both styles are called the same way.',
        ],
        [
          'Functions take parameters and return values',
          'Arrow functions use the => syntax',
          'Give functions clear names that describe what they do',
        ],
        `function add(a, b) {
  return a + b;
}

const double = (n) => n * 2;

console.log(add(2, 3)); // 5
console.log(double(4)); // 8`
      ),
      chapter(
        4,
        'Arrays and Objects',
        'Organize data and transform it with array methods.',
        [
          'Arrays hold ordered lists of values, while objects hold named properties. Together they describe most data in an application.',
          'Array methods such as map, filter, and reduce let you transform lists without writing manual loops. map returns a new array with changed items, and filter keeps only the items that pass a test.',
        ],
        [
          'Arrays are ordered lists, objects are named properties',
          'map transforms every item into a new array',
          'filter keeps only the items that pass a test',
        ],
        `const scores = [40, 75, 90];
const passed = scores.filter((s) => s >= 50);
const curved = scores.map((s) => s + 5);

const student = { name: "Ava", scores };`
      ),
      chapter(
        5,
        'Working with the DOM',
        'Change a web page and respond to clicks.',
        [
          "The DOM is the browser's live model of a web page. JavaScript can read it, change it, and react to user actions.",
          'Select an element with document.getElementById or document.querySelector, then update its text or attach an event listener.',
        ],
        [
          'The DOM represents the page as a tree of elements',
          'getElementById and querySelector select elements',
          'Event listeners run code when something happens',
        ],
        `const button = document.getElementById("save");

button.addEventListener("click", () => {
  button.textContent = "Saved!";
});`
      ),
    ],
  },

  {
    id: 'python-programming',
    title: 'Python Programming',
    description:
      'Start programming with Python. Cover syntax, loops, functions, and the core data types.',
    category: 'Programming',
    difficulty: 'Beginner',
    instructor: 'Priya Nair',
    chapters: [
      chapter(
        1,
        'Getting Started with Python',
        'Write and run your first program.',
        [
          'Python is a readable, general-purpose language used for web apps, data analysis, automation, and more. Its clean syntax makes it a popular first language.',
          'You run Python code from a file or in an interactive shell. The print function shows output, and indentation, not braces, defines blocks of code.',
        ],
        [
          'Python uses indentation to group code',
          'print() displays output',
          'Comments start with #',
        ],
        `# Your first program
print("Hello, LearnQuiz!")`
      ),
      chapter(
        2,
        'Variables and Data Types',
        'Name values and learn the core types.',
        [
          'A variable is a name that points to a value. You create one by assigning with =, and Python works out the type for you.',
          'Common types are int, float, str, and bool. Use type() to check a value, and functions like int() and str() to convert between types.',
        ],
        [
          'Assign a value with = to create a variable',
          'Core types: int, float, str, bool',
          'type() shows the type of a value',
        ],
        `name = "Ava"
age = 21
is_student = True

print(type(age))  # <class 'int'>`
      ),
      chapter(
        3,
        'Control Flow and Loops',
        'Branch with conditions and repeat with loops.',
        [
          'Use if, elif, and else to choose what runs. Conditions use comparison operators such as ==, !=, <, and >.',
          'A for loop repeats code for each item in a sequence, and range() produces a sequence of numbers. A while loop repeats until its condition becomes false.',
        ],
        [
          'if, elif, and else choose between paths',
          'for loops walk through a sequence',
          'range() generates numbers to loop over',
        ],
        `for number in range(1, 4):
    if number % 2 == 0:
        print(number, "is even")
    else:
        print(number, "is odd")`
      ),
      chapter(
        4,
        'Functions',
        'Package code so you can reuse it.',
        [
          'Functions group code you want to reuse. Define one with def, list its parameters, and use return to send back a result.',
          'Parameters can have default values, which makes them optional when you call the function.',
        ],
        [
          'def defines a function',
          'return sends a value back to the caller',
          'Default values make parameters optional',
        ],
        `def greet(name, greeting="Hello"):
    return greeting + ", " + name + "!"

print(greet("Ava"))
print(greet("Sam", "Welcome"))`
      ),
      chapter(
        5,
        'Lists and Dictionaries',
        'Store collections of values.',
        [
          'A list is an ordered, changeable collection written with square brackets. A dictionary stores key-value pairs written with curly braces and lets you look up values by key.',
          'You can loop over both. Lists are best when order matters, and dictionaries are best when you need to find data by name.',
        ],
        [
          'Lists use [] and keep their order',
          'Dictionaries use {} and store key-value pairs',
          'append() adds an item to the end of a list',
        ],
        `scores = [70, 85, 92]
scores.append(100)

student = {"name": "Ava", "level": 2}
print(student["name"])`
      ),
    ],
  },

  {
    id: 'data-structures',
    title: 'Data Structures',
    description:
      'Understand how arrays, stacks, queues, hash tables, and trees work, and when to use each.',
    category: 'Computer Science',
    difficulty: 'Intermediate',
    instructor: 'Prof. Daniel Kim',
    chapters: [
      chapter(
        1,
        'Why Data Structures Matter',
        'Learn why organizing data changes performance.',
        [
          'A data structure is a way of organizing data so it can be used efficiently. The right choice can make a program faster and easier to reason about.',
          'Big-O notation describes how the work grows as the input grows. O(1) means constant time, O(n) grows with the size of the input, and O(log n) grows slowly even for large inputs.',
        ],
        [
          'Data structures organize data for specific tasks',
          'Big-O describes how cost grows with input size',
          'O(1) is constant, O(log n) is slow growth, O(n) is linear',
        ],
        `// O(1): one step, however large the array is
const first = items[0];

// O(n): one step per item
for (const item of items) {
  console.log(item);
}`
      ),
      chapter(
        2,
        'Arrays and Linked Lists',
        'Compare two ways to store ordered data.',
        [
          'An array stores items next to each other in memory, so reading an item by index takes constant time. Inserting in the middle is slower because later items must shift.',
          'A linked list stores each item in a node that points to the next one. Inserting after a known node is quick, but finding an item means walking the list from the start.',
        ],
        [
          'Arrays give O(1) access by index',
          'Linked lists make insertion cheap but searching slow',
          'Pick based on whether you read or insert more',
        ],
        `class Node {
  constructor(value) {
    this.value = value;
    this.next = null;
  }
}

const head = new Node(1);
head.next = new Node(2);`
      ),
      chapter(
        3,
        'Stacks and Queues',
        'Last in first out, and first in first out.',
        [
          'A stack is last in, first out (LIFO). Think of a pile of plates: you add and remove from the top. Stacks power undo features and function calls.',
          'A queue is first in, first out (FIFO), like a line at a ticket counter. Items are added at the back and removed from the front. Queues are used for scheduling and task processing.',
        ],
        [
          'Stack = LIFO, add and remove at the top',
          'Queue = FIFO, add at the back and remove from the front',
          'Both are simple but useful building blocks',
        ],
        `const stack = [];
stack.push("a");
stack.push("b");
stack.pop(); // "b"

const queue = [];
queue.push("a");
queue.push("b");
queue.shift(); // "a"`
      ),
      chapter(
        4,
        'Hash Tables',
        'Look up values by key in near-constant time.',
        [
          'A hash table stores key-value pairs. A hash function turns each key into a number, which decides where the value is stored, so lookups are fast on average.',
          'Two keys can hash to the same spot, which is called a collision. Good hash tables handle collisions, for example by keeping a small list at each spot.',
        ],
        [
          'Average lookup, insert, and delete are O(1)',
          'A hash function maps a key to a storage position',
          'Collisions are expected and must be handled',
        ],
        `const ages = new Map();
ages.set("Ava", 21);
ages.set("Sam", 25);

console.log(ages.get("Ava")); // 21`
      ),
      chapter(
        5,
        'Trees and Traversal',
        'Work with hierarchical data.',
        [
          'A tree is a hierarchy of nodes. The top node is the root, and each node can have children. In a binary tree, every node has at most two children.',
          'Traversal means visiting every node in a set order. In-order traversal visits the left subtree, then the node, then the right subtree. In a binary search tree this visits values in sorted order.',
        ],
        [
          'A tree has a root and child nodes',
          'A binary tree node has at most two children',
          'In-order traversal visits left, node, right',
        ],
        `function inOrder(node) {
  if (node === null) return;
  inOrder(node.left);
  console.log(node.value);
  inOrder(node.right);
}`
      ),
    ],
  },
];
