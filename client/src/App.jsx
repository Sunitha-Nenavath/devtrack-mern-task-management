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
import StudyTimetable from "./components/StudyTimetable.jsx";
import {
  checkHealth,
  clearStoredToken,
  createTask,
  createTimetableSlot,
  deleteTask,
  deleteTimetableSlot,
  fetchCurrentUser,
  fetchTaskStats,
  fetchTasks,
  fetchTimetableSlots,
  getStoredToken,
  setStoredToken,
  setUnauthorizedHandler,
  updateTask,
  updateTimetableSlot,
} from "./services/taskApi.js";

const VIEW_TITLES = {
  dashboard: "Dashboard",
  all: "All Tasks",
  pending: "Pending Tasks",
  "in-progress": "In Progress",
  completed: "Completed Tasks",
  "high-priority": "High Priority",
  timetable: "Study Timetable",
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

  const [timetableSlots, setTimetableSlots] = useState([]);
  const [isLoadingTimetable, setIsLoadingTimetable] = useState(false);
  const [timetableError, setTimetableError] = useState("");
  const [isSlotFormOpen, setIsSlotFormOpen] = useState(false);
  const [editingSlot, setEditingSlot] = useState(null);
  const [isSubmittingSlot, setIsSubmittingSlot] = useState(false);
  const [slotFormServerError, setSlotFormServerError] = useState("");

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
    setTimetableSlots([]);
    setTimetableError("");
    setIsSlotFormOpen(false);
    setEditingSlot(null);
    setSlotFormServerError("");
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

  const loadTimetable = useCallback(async () => {
    if (!currentUser) return;
    setIsLoadingTimetable(true);
    setTimetableError("");
    try {
      const data = await fetchTimetableSlots();
      setTimetableSlots(data);
      setApiStatus("connected");
    } catch (error) {
      if (error.status === 401) return;
      if (error.isNetworkError) setApiStatus("offline");
      setTimetableError(error.message);
    } finally {
      setIsLoadingTimetable(false);
    }
  }, [currentUser]);

  const refreshAll = useCallback(async () => {
    if (!currentUser) return;
    try {
      await checkHealth();
      setApiStatus("connected");
    } catch {
      setApiStatus("offline");
    }
    await Promise.all([loadTasks(), loadStats(), loadTimetable()]);
  }, [currentUser, loadTasks, loadStats, loadTimetable]);

  useEffect(() => {
    if (currentUser) loadTasks();
  }, [currentUser, loadTasks]);

  useEffect(() => {
    if (currentUser) loadStats();
  }, [currentUser, loadStats]);

  useEffect(() => {
    if (currentUser) loadTimetable();
  }, [currentUser, loadTimetable]);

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
    if (item.filter) {
      setStatusFilter(item.filter.status);
      setPriorityFilter(item.filter.priority);
    }
    setSidebarOpen(false);
  };

  const handleOpenCreateSlot = (defaultDay) => {
    setEditingSlot(defaultDay ? { dayOfWeek: defaultDay } : null);
    setSlotFormServerError("");
    setIsSlotFormOpen(true);
  };

  const handleOpenEditSlot = (slot) => {
    setEditingSlot(slot);
    setSlotFormServerError("");
    setIsSlotFormOpen(true);
  };

  const handleCloseSlotForm = () => {
    setIsSlotFormOpen(false);
    setEditingSlot(null);
    setSlotFormServerError("");
  };

  const handleSubmitSlot = async (payload) => {
    setIsSubmittingSlot(true);
    setSlotFormServerError("");
    try {
      if (editingSlot?._id) {
        const result = await updateTimetableSlot(editingSlot._id, payload);
        showToast(result.message || "Study block updated.");
      } else {
        const result = await createTimetableSlot(payload);
        showToast(result.message || "Study block added to your timetable.");
      }
      handleCloseSlotForm();
      await loadTimetable();
    } catch (error) {
      if (error.status === 401) return;
      setSlotFormServerError(error.message);
      if (error.isNetworkError) setApiStatus("offline");
    } finally {
      setIsSubmittingSlot(false);
    }
  };

  const handleToggleSlotComplete = async (slot) => {
    try {
      const result = await updateTimetableSlot(slot._id, { completed: !slot.completed });
      showToast(result.data.completed ? "Study session completed!" : "Marked as upcoming.");
      await loadTimetable();
    } catch (error) {
      if (error.status === 401) return;
      setTimetableError(error.message);
    }
  };

  const handleDeleteSlot = async (id) => {
    try {
      const result = await deleteTimetableSlot(id);
      showToast(result.message || "Study block removed.");
      await loadTimetable();
    } catch (error) {
      if (error.status === 401) return;
      setTimetableError(error.message);
    }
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
        timetableCount={timetableSlots.length}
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
          primaryActionLabel={activeView === "timetable" ? "Add Study Block" : "New Task"}
          onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
          onCreateTask={
            activeView === "timetable" ? () => handleOpenCreateSlot() : handleOpenCreateForm
          }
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

          {activeView === "timetable" ? (
            <StudyTimetable
              slots={timetableSlots}
              isLoading={isLoadingTimetable}
              errorMessage={timetableError}
              isFormOpen={isSlotFormOpen}
              editingSlot={editingSlot}
              isSubmitting={isSubmittingSlot}
              formServerError={slotFormServerError}
              onRetry={loadTimetable}
              onOpenCreate={handleOpenCreateSlot}
              onOpenEdit={handleOpenEditSlot}
              onCloseForm={handleCloseSlotForm}
              onSubmitSlot={handleSubmitSlot}
              onToggleComplete={handleToggleSlotComplete}
              onDeleteSlot={handleDeleteSlot}
            />
          ) : (
            <>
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
            </>
          )}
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
