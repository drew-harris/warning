import { id, type InstaQLEntity } from "@instantdb/react";
import { useState } from "react";
import "./index.css";
import type { AppSchema } from "./instant.schema";
import { db } from "./lib/db";

type RootTodo = InstaQLEntity<AppSchema, "todos", { subtodos: {} }>;
type Subtodo = InstaQLEntity<AppSchema, "subtodos">;

export function App() {
  const { isLoading, error, data } = db.useQuery({
    todos: {
      subtodos: {
        $: {
          limit: 4,
        },
      },
    },
  });

  if (isLoading) {
    return null;
  }
  if (error) {
    return <div className="text-red-500 p-4">Error: {error.message}</div>;
  }

  const sortedTodos = [...data.todos].sort((a, b) => a.createdAt - b.createdAt);

  return (
    <div className="p-8 grid-cols-2 items-start gap-2 grid">
      <Welcome />
      <div className="bg-white rounded-lg p-6 border border-neutral-200 shadow flex flex-col">
        <h2 className="tracking-wide text-[#F54A00] text-2xl">Todos</h2>
        <div className="text-xs pb-4">
          Open another tab to see todos update in realtime!
        </div>
        <div className="border rounded border-neutral-300">
          <TodoForm />
          <TodoList todos={sortedTodos} />
          <ActionBar todos={sortedTodos} />
        </div>
      </div>
    </div>
  );
}

function addTodo(text: string) {
  db.transact(
    db.tx.todos[id()].update({
      text,
      done: false,
      createdAt: Date.now(),
    }),
  );
}

function addSubtodo(todoId: string, text: string) {
  const subtodoId = id();
  db.transact(
    db.tx.subtodos[subtodoId]
      .update({
        text,
        done: false,
        createdAt: Date.now(),
      })
      .link({ todo: todoId }),
  );
}

function deleteTodo(todo: RootTodo) {
  db.transact(db.tx.todos[todo.id].delete());
}

function deleteSubtodo(subtodo: Subtodo) {
  db.transact(db.tx.subtodos[subtodo.id].delete());
}

function toggleTodo(todo: RootTodo) {
  db.transact(db.tx.todos[todo.id].update({ done: !todo.done }));
}

function toggleSubtodo(subtodo: Subtodo) {
  db.transact(db.tx.subtodos[subtodo.id].update({ done: !subtodo.done }));
}

function deleteCompleted(todos: RootTodo[]) {
  const todoTxs = todos
    .filter((todo) => todo.done)
    .map((todo) => db.tx.todos[todo.id].delete());

  const subtodoTxs = todos
    .filter((todo) => !todo.done)
    .flatMap((todo) =>
      todo.subtodos
        .filter((subtodo) => subtodo.done)
        .map((subtodo) => db.tx.subtodos[subtodo.id].delete()),
    );

  if (todoTxs.length + subtodoTxs.length === 0) return;
  db.transact([...todoTxs, ...subtodoTxs]);
}

function TodoForm() {
  const [text, setText] = useState("");

  return (
    <div className="flex items-center h-10 border-neutral-300">
      <form
        className="flex-1 h-full"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          addTodo(text.trim());
          setText("");
        }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="w-full h-full placeholder-neutral-300 px-2 outline-none bg-transparent"
          autoFocus
          placeholder="What needs to be done?"
          type="text"
          name="input"
        />
      </form>
    </div>
  );
}

function TodoList({ todos }: { todos: RootTodo[] }) {
  return (
    <div className="divide-y divide-neutral-300">
      {todos.map((todo) => {
        const subtodos = [...todo.subtodos].sort(
          (a, b) => a.createdAt - b.createdAt,
        );

        return (
          <div key={todo.id} className="py-1">
            <div className="flex items-center h-10">
              <div className="h-full px-2 flex items-center justify-center">
                <div className="w-5 h-5 flex items-center justify-center">
                  <input
                    type="checkbox"
                    className="cursor-pointer"
                    checked={todo.done}
                    onChange={() => toggleTodo(todo)}
                  />
                </div>
              </div>
              <div className="flex-1 px-2 overflow-hidden flex items-center">
                {todo.done ? (
                  <span className="line-through">{todo.text}</span>
                ) : (
                  <span>{todo.text}</span>
                )}
              </div>
              <button
                className="h-full px-2 flex items-center justify-center text-neutral-300 hover:text-neutral-500"
                onClick={() => deleteTodo(todo)}
              >
                X
              </button>
            </div>

            <SubtodoForm todoId={todo.id} />

            {subtodos.length > 0 && (
              <div className="pl-8 pr-2 pb-1">
                {subtodos.map((subtodo) => (
                  <div key={subtodo.id} className="flex items-center h-8">
                    <div className="w-5 h-5 flex items-center justify-center">
                      <input
                        type="checkbox"
                        className="cursor-pointer"
                        checked={subtodo.done}
                        onChange={() => toggleSubtodo(subtodo)}
                      />
                    </div>
                    <div className="flex-1 px-2 overflow-hidden flex items-center text-sm">
                      {subtodo.done ? (
                        <span className="line-through">{subtodo.text}</span>
                      ) : (
                        <span>{subtodo.text}</span>
                      )}
                    </div>
                    <button
                      className="h-full px-2 flex items-center justify-center text-neutral-300 hover:text-neutral-500"
                      onClick={() => deleteSubtodo(subtodo)}
                    >
                      X
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function SubtodoForm({ todoId }: { todoId: string }) {
  const [text, setText] = useState("");

  return (
    <form
      className="pl-8 pr-2 pb-1"
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        addSubtodo(todoId, text.trim());
        setText("");
      }}
    >
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="w-full h-8 text-sm placeholder-neutral-300 px-2 outline-none bg-neutral-50 border border-neutral-200 rounded"
        placeholder="Add sub todo"
        type="text"
        name="subtodo"
      />
    </form>
  );
}

function ActionBar({ todos }: { todos: RootTodo[] }) {
  const remainingTopLevel = todos.filter((todo) => !todo.done).length;
  const remainingSubtodos = todos
    .flatMap((todo) => todo.subtodos)
    .filter((subtodo) => !subtodo.done).length;

  return (
    <div className="flex justify-between items-center h-10 px-2 text-xs border-t border-neutral-300">
      <div>Remaining todos: {remainingTopLevel + remainingSubtodos}</div>
      <button
        className=" text-neutral-300 hover:text-neutral-500"
        onClick={() => deleteCompleted(todos)}
      >
        Delete Completed
      </button>
    </div>
  );
}

export function Welcome() {
  return (
    <div className="bg-white p-6 rounded-lg border border-neutral-200 shadow flex  justify-center flex-col gap-2">
      <h2 className="tracking-wide text-[#F54A00] text-2xl text-center">
        Bun + React + Instant DB
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 grow gap-2">
        <a
          href="https://bun.com/docs/bundler/fullstack"
          target="_blank"
          rel="noopener noreferrer"
          className="border hover:bg-neutral-100 py-8 shadow flex flex-col gap-2 items-center justify-center font-semibold border-neutral-200 rounded"
        >
          <img src="https://bun.com/logo.svg" width={34}></img>
          Bun Docs
        </a>
        <a
          target="_blank"
          href="https://www.instantdb.com/docs"
          rel="noopener noreferrer"
          className="border shadow flex flex-col py-8 gap-2 hover:bg-neutral-100 items-center justify-center font-semibold border-neutral-200 rounded"
        >
          <img
            src="https://www.instantdb.com/img/icon/logo-512.svg"
            width={34}
          ></img>
          Instant Docs
        </a>
      </div>
    </div>
  );
}
