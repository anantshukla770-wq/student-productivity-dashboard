const TASK_KEY = 'studyflow.tasks.v1';
const SESSION_KEY = 'studyflow.sessions.v1';

const $ = id => document.getElementById(id);

const read = key => {
    try {
        const value = JSON.parse(localStorage.getItem(key));
        return Array.isArray(value) ? value : [];
    } catch {
        return [];
    }
};

let tasks = read(TASK_KEY);
let sessions = read(SESSION_KEY);
let filter = 'all';
let searchQuery = '';

const save = () => {
    localStorage.setItem(TASK_KEY, JSON.stringify(tasks));
    localStorage.setItem(SESSION_KEY, JSON.stringify(sessions));
};

const make = (tag, text, cls) => {
    const el = document.createElement(tag);
    el.textContent = text;

    if (cls) el.className = cls;

    return el;
};

const formatDate = s => {
    if (!s) return 'No due date';

    const d = new Date(s + 'T12:00:00');

    return Number.isNaN(d.getTime())
        ? 'No due date'
        : d.toLocaleDateString();
};

// NEW FEATURE: Edit existing task
function editTask(task) {

    const newTitle = prompt('Edit task name:', task.title);

    if (newTitle === null) return;

    const title = newTitle.trim();

    if (!title || title.length > 100) {
        alert('Task name must contain 1 to 100 characters.');
        return;
    }

    const newPriority = prompt(
        'Enter priority (High, Medium, Low):',
        task.priority
    );

    if (newPriority === null) return;

    const priority = newPriority.trim().toLowerCase();

    const validPriorities = {
        high: 'High',
        medium: 'Medium',
        low: 'Low'
    };

    if (!validPriorities[priority]) {
        alert('Please enter High, Medium or Low.');
        return;
    }

    const newDue = prompt(
        'Enter due date (YYYY-MM-DD), or leave blank:',
        task.due || ''
    );

    if (newDue === null) return;

    const due = newDue.trim();

    if (due && !/^\d{4}-\d{2}-\d{2}$/.test(due)) {
        alert('Please use YYYY-MM-DD date format.');
        return;
    }

    if (due) {
        const parsed = new Date(due + 'T12:00:00');

        if (
            Number.isNaN(parsed.getTime()) ||
            parsed.getFullYear() !== Number(due.slice(0, 4)) ||
            parsed.getMonth() + 1 !== Number(due.slice(5, 7)) ||
            parsed.getDate() !== Number(due.slice(8, 10))
        ) {
            alert('Please enter a valid date.');
            return;
        }
    }

    task.title = title;
    task.priority = validPriorities[priority];
    task.due = due;

    save();
    render();
}

function render() {

    const done = tasks.filter(t => t.done).length;

    $('total').textContent = tasks.length;
    $('completed').textContent = done;
    $('pending').textContent = tasks.length - done;

    $('percent').textContent = tasks.length
        ? Math.round(done / tasks.length * 100) + '%'
        : '0%';

    const list = $('taskList');
    list.replaceChildren();

    const visible = tasks.filter(t => {

        const matchesFilter =
            filter === 'all' ||
            (filter === 'done' ? t.done : !t.done);

        const matchesSearch = t.title
            .toLowerCase()
            .includes(searchQuery);

        return matchesFilter && matchesSearch;
    });

    $('emptyTasks').hidden = visible.length > 0;

    visible.forEach(t => {

        const li = make('li', '', t.done ? 'done' : '');

        const check = document.createElement('input');
        check.type = 'checkbox';
        check.checked = !!t.done;

        check.setAttribute(
            'aria-label',
            'Mark ' + t.title + ' complete'
        );

        check.addEventListener('change', () => {
            t.done = check.checked;
            save();
            render();
        });

        const info = make('div', '', 'task-info');

        info.append(
            make('span', t.title),
            make('small', formatDate(t.due) + ' · ')
        );

        const badge = make(
            'span',
            t.priority,
            'badge ' + t.priority
        );

        info.lastChild.append(badge);

        // NEW: Edit button
        const edit = make('button', 'Edit', 'secondary');
        edit.type = 'button';

        edit.setAttribute(
            'aria-label',
            'Edit ' + t.title
        );

        edit.addEventListener('click', () => {
            editTask(t);
        });

        const del = make('button', 'Delete', 'delete');
        del.type = 'button';

        del.setAttribute(
            'aria-label',
            'Delete ' + t.title
        );

        del.addEventListener('click', () => {
            tasks = tasks.filter(x => x.id !== t.id);
            save();
            render();
        });

        li.append(check, info, edit, del);
        list.append(li);
    });

    const total = sessions.reduce(
        (sum, s) => sum + Number(s.minutes || 0),
        0
    );

    $('studyTime').textContent = total >= 60
        ? Math.floor(total / 60) + 'h ' + total % 60 + 'm'
        : total + ' min';

    const sl = $('sessionList');
    sl.replaceChildren();

    $('emptySessions').hidden = sessions.length > 0;

    sessions.slice().reverse().slice(0, 8).forEach(s => {

        const li = make('li');
        const info = make('div');

        info.append(
            make('strong', s.subject),
            make('small', new Date(s.date).toLocaleDateString())
        );

        const right = make('div');

        right.append(
            make('span', s.minutes + ' min ')
        );

        const del = make('button', '×', 'delete');
        del.type = 'button';

        del.setAttribute(
            'aria-label',
            'Delete session for ' + s.subject
        );

        del.addEventListener('click', () => {
            sessions = sessions.filter(x => x.id !== s.id);
            save();
            render();
        });

        right.append(del);
        li.append(info, right);
        sl.append(li);
    });
}

function id() {
    return crypto.randomUUID
        ? crypto.randomUUID()
        : Date.now() + '-' + Math.random();
}

// Display today's date
$('today').textContent = new Date().toLocaleDateString(
    undefined,
    {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    }
);

// Add task
$('taskForm').addEventListener('submit', e => {

    e.preventDefault();

    const title = $('taskInput').value.trim();

    if (!title) return;

    tasks.push({
        id: id(),
        title,
        priority: $('priority').value,
        due: $('due').value,
        done: false
    });

    save();
    e.target.reset();
    render();
});

// Live task search
$('taskSearch').addEventListener('input', e => {
    searchQuery = e.target.value.trim().toLowerCase();
    render();
});

// Log study session
$('sessionForm').addEventListener('submit', e => {

    e.preventDefault();

    const subject = $('subject').value.trim();
    const minutes = Number($('minutes').value);

    if (
        !subject ||
        !Number.isInteger(minutes) ||
        minutes < 1 ||
        minutes > 600
    ) return;

    sessions.push({
        id: id(),
        subject,
        minutes,
        date: new Date().toISOString()
    });

    save();
    e.target.reset();
    $('minutes').value = 30;
    render();
});

// Task status filters
document.querySelectorAll('[data-filter]').forEach(b => {

    b.addEventListener('click', () => {

        filter = b.dataset.filter;

        document.querySelectorAll('[data-filter]').forEach(x => {
            x.classList.toggle('active', x === b);
        });

        render();
    });
});

// Reset dashboard
$('reset').addEventListener('click', () => {

    if (confirm('Delete all your tasks and study sessions?')) {
        tasks = [];
        sessions = [];
        save();
        render();
    }
});

render();
