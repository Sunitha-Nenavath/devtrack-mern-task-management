import { useCallback, useEffect, useRef, useState } from "react";
import AuthPage from "./components/AuthPage.jsx";
import Navbar from "./components/Navbar.jsx";
import Sidebar from "./components/Sidebar.jsx";
import Dashboard from "./components/Dashboard.jsx";
import FilterBar from "./components/FilterBar.jsx";
import TaskList from "./components/TaskList.jsx";
import TaskForm from "./components/TaskForm.jsx";
import LoadingSpinner from "./components/LoadingSpinner.jsx";
import ErrorMessage from "./components/ErrorMessage.jsx";
import DeleteConfirmation from "./components/DeleteConfirmation.jsx";
import {
  checkHealth,
  clearStoredToken,
  createTask,
  deleteTask,
  fetchCurrentUser,
  fetchTaskStats,
  fetchTasks,
  getStoredToken,
  setStoredToken,
  setUnauthorizedHandler,
  updateTask,
} from "./services/taskApi.js";

const VIEW_TITLES = {
  dashboard: "Dashboard",
  all: "All Tasks",
  pending: "Pending Tasks",
  "in-progress": "In Progress",
  completed: "Completed Tasks",
  "high-priority": "High Priority",
};

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState(() => Boolean(getStoredToken()));
  const [authMessage, setAuthMessage] = useState("");

  const [activeView, setActiveView] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState(null);
  const [apiStatus, setApiStatus] = useState("checking");

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");

  const [isLoadingTasks, setIsLoadingTasks] = useState(false);
  const [isLoadingStats, setIsLoadingStats] = useState(false);
  const [errorState, setErrorState] = useState({ message: "", details: [] });

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formServerError, setFormServerError] = useState("");

  const [selectedTask, setSelectedTask] = useState(null);
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, type = "success") => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 3500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const resetWorkspaceState = useCallback(() => {
    setTasks([]);
    setStats(null);
    setActiveView("dashboard");
    setSidebarOpen(false);
    setSearchInput("");
    setDebouncedSearch("");
    setStatusFilter("All");
    setPriorityFilter("All");
    setErrorState({ message: "", details: [] });
    setIsFormOpen(false);
    setEditingTask(null);
    setFormServerError("");
    setSelectedTask(null);
    setTaskToDelete(null);
    setToast(null);
  }, []);

  const handleLogout = useCallback(
    (message = "") => {
      clearStoredToken();
      setCurrentUser(null);
      setAuthMessage(typeof message === "string" ? message : "");
      resetWorkspaceState();
    },
    [resetWorkspaceState]
  );

  // Register global 401 handler so expired/invalid tokens return cleanly to Login
  useEffect(() => {
    setUnauthorizedHandler((msg) => {
      handleLogout(msg || "Your session expired. Please sign in again.");
    });
    return () => setUnauthorizedHandler(null);
  }, [handleLogout]);

  // Verify any saved JWT on initial page load
  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setIsCheckingAuth(false);
      return;
    }

    let cancelled = false;
    fetchCurrentUser()
      .then((user) => {
        if (!cancelled) {
          setCurrentUser(user);
          setApiStatus("connected");
        }
      })
      .catch((error) => {
        if (!cancelled) {
          clearStoredToken();
          setCurrentUser(null);
          if (error.isNetworkError) {
            setApiStatus("offline");
            setAuthMessage(error.message);
          }
        }
      })
      .finally(() => {
        if (!cancelled) setIsCheckingAuth(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleAuthSuccess = useCallback(
    (token, user, message) => {
      setStoredToken(token);
      resetWorkspaceState();
      setAuthMessage("");
      setCurrentUser(user);
      setApiStatus("connected");
      showToast(message || `Welcome, ${user.name}!`);
    },
    [resetWorkspaceState, showToast]
  );

  // Debounce search input so we avoid firing an HTTP request on every keystroke
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadStats = useCallback(async () => {
    if (!currentUser) return;
    setIsLoadingStats(true);
    try {
      const data = await fetchTaskStats();
      setStats(data);
    } catch {
      // Main task fetch surfaces the user-facing error banner
    } finally {
      setIsLoadingStats(false);
    }
  }, [currentUser]);

  const loadTasks = useCallback(async () => {
    if (!currentUser) return;
    setIsLoadingTasks(true);
    setErrorState({ message: "", details: [] });
    try {
      const data = await fetchTasks({
        search: debouncedSearch,
        status: statusFilter,
        priority: priorityFilter,
      });
      setTasks(data);
      setApiStatus("connected");
    } catch (error) {
      if (error.status === 401) return;
      setApiStatus("offline");
      setErrorState({
        message: error.message,
        details: error.details || [],
      });
    } finally {
      setIsLoadingTasks(false);
    }
  }, [currentUser, debouncedSearch, statusFilter, priorityFilter]);

  const refreshAll = useCallback(async () => {
    if (!currentUser) return;
    try {
      await checkHealth();
      setApiStatus("connected");
    } catch {
      setApiStatus("offline");
    }
    await Promise.all([loadTasks(), loadStats()]);
  }, [currentUser, loadTasks, loadStats]);

  useEffect(() => {
    if (currentUser) loadTasks();
  }, [currentUser, loadTasks]);

  useEffect(() => {
    if (currentUser) loadStats();
  }, [currentUser, loadStats]);

  if (isCheckingAuth) {
    return (
      <div className="auth-loading-screen">
        <LoadingSpinner label="Verifying your DevTrack session..." />
      </div>
    );
  }

  // Visitors who are not signed in see ONLY the Login / Register screen
  if (!currentUser) {
    return <AuthPage onAuthSuccess={handleAuthSuccess} initialMessage={authMessage} />;
  }

  const hasActiveFilters =
    searchInput.trim() !== "" || statusFilter !== "All" || priorityFilter !== "All";

  const handleSelectView = (item) => {
    setActiveView(item.id);
    setStatusFilter(item.filter.status);
    setPriorityFilter(item.filter.priority);
    setSidebarOpen(false);
  };

  const handleQuickFilter = (filter) => {
    setStatusFilter(filter.status);
    setPriorityFilter(filter.priority);
    if (filter.priority === "High") {
      setActiveView("high-priority");
    } else if (filter.status === "Pending") {
      setActiveView("pending");
    } else if (filter.status === "In Progress") {
      setActiveView("in-progress");
    } else if (filter.status === "Completed") {
      setActiveView("completed");
    } else {
      setActiveView("all");
    }
  };

  const handleClearFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setStatusFilter("All");
    setPriorityFilter("All");
    if (activeView !== "dashboard") setActiveView("all");
  };

  const handleOpenCreateForm = () => {
    setEditingTask(null);
    setFormServerError("");
    setIsFormOpen(true);
  };

  const handleOpenEditForm = (task) => {
    setEditingTask(task);
    setFormServerError("");
    setIsFormOpen(true);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingTask(null);
    setFormServerError("");
  };

  const handleSubmitForm = async (payload) => {
    setIsSubmitting(true);
    setFormServerError("");
    try {
      if (editingTask?._id) {
        const result = await updateTask(editingTask._id, payload);
        showToast(result.message || "Task updated successfully.");
      } else {
        const result = await createTask(payload);
        showToast(result.message || "Task created successfully.");
      }
      handleCloseForm();
      await Promise.all([loadTasks(), loadStats()]);
    } catch (error) {
      if (error.status === 401) return;
      setFormServerError(error.message);
      if (error.isNetworkError) setApiStatus("offline");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!taskToDelete?._id) return;
    setIsDeleting(true);
    try {
      const result = await deleteTask(taskToDelete._id);
      if (selectedTask?._id === taskToDelete._id) setSelectedTask(null);
      setTaskToDelete(null);
      showToast(result.message || "Task deleted successfully.");
      await Promise.all([loadTasks(), loadStats()]);
    } catch (error) {
      if (error.status === 401) return;
      setTaskToDelete(null);
      setErrorState({ message: error.message, details: error.details || [] });
      if (error.isNetworkError) setApiStatus("offline");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="app-layout">
      <Sidebar
        activeView={activeView}
        isOpen={sidebarOpen}
        stats={stats}
        user={currentUser}
        onSelectView={handleSelectView}
        onClose={() => setSidebarOpen(false)}
        onLogout={() => handleLogout("")}
      />

      <div className="app-main">
        <Navbar
          pageTitle={VIEW_TITLES[activeView] || "DevTrack"}
          apiStatus={apiStatus}
          user={currentUser}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          onCreateTask={handleOpenCreateForm}
          onRefresh={refreshAll}
          onLogout={() => handleLogout("")}
        />

        <main className="app-content">
          {toast && (
            <div className={`toast toast-${toast.type}`} role="status" aria-live="polite">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M8.5 12.5l2.5 2.5 4.5-5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>{toast.message}</span>
              <button
                type="button"
                className="toast-close"
                onClick={() => setToast(null)}
                aria-label="Dismiss notification"
              >
                ×
              </button>
            </div>
          )}

          {activeView === "dashboard" && (
            <Dashboard
              stats={stats}
              isLoading={isLoadingStats}
              onQuickFilter={handleQuickFilter}
            />
          )}

          <section className="tasks-section" aria-label="Tasks workspace">
            <div className="section-heading">
              <h2>
                {activeView === "dashboard"
                  ? `${currentUser.name.split(" ")[0]}'s Development Tasks`
                  : VIEW_TITLES[activeView]}
              </h2>
              <p>Search, filter, update status, and keep your private priorities on track.</p>
            </div>

            <FilterBar
              search={searchInput}
              status={statusFilter}
              priority={priorityFilter}
              onSearchChange={setSearchInput}
              onStatusChange={(value) => {
                setStatusFilter(value);
                if (activeView !== "dashboard" && value === "All" && priorityFilter === "All") {
                  setActiveView("all");
                }
              }}
              onPriorityChange={(value) => {
                setPriorityFilter(value);
                if (activeView !== "dashboard" && value === "All" && statusFilter === "All") {
                  setActiveView("all");
                }
              }}
              onClearFilters={handleClearFilters}
              resultCount={tasks.length}
            />

            <ErrorMessage
              message={errorState.message}
              details={errorState.details}
              onRetry={refreshAll}
            />

            {isLoadingTasks ? (
              <LoadingSpinner label="Fetching your tasks..." />
            ) : !errorState.message ? (
              <TaskList
                tasks={tasks}
                hasActiveFilters={hasActiveFilters}
                selectedTask={selectedTask}
                onSelectTask={setSelectedTask}
                onCloseDetail={() => setSelectedTask(null)}
                onEdit={handleOpenEditForm}
                onDelete={setTaskToDelete}
                onClearFilters={handleClearFilters}
                onCreateTask={handleOpenCreateForm}
              />
            ) : null}
          </section>
        </main>
      </div>

      <TaskForm
        isOpen={isFormOpen}
        initialTask={editingTask}
        isSubmitting={isSubmitting}
        serverError={formServerError}
        onClose={handleCloseForm}
        onSubmit={handleSubmitForm}
      />

      <DeleteConfirmation
        task={taskToDelete}
        isDeleting={isDeleting}
        onCancel={() => setTaskToDelete(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

export default App;
