//Подключения 
const express = require("express");
const path = require("path");
const app = express();
const fs = require("fs");

const PORT = 3000;

const pool = require("./db");

app.get("/test-db", async (req, res) => {
    try {
        const result = await pool.query("SELECT NOW()");
        res.send(`Текущее время в БД ${result.rows[0].now}`);
    } catch (err) {
        console.error("Ошибка подключения к БД:", err);
        res.status(500).send("Ошибка подключения к БД");
    }
})


//EJS
app.set("view engine", "ejs");
app.set("views", path.join(process.cwd(), "front", "views"));

//Путь до JSON
const usersFile = path.join(__dirname, "data", "users.json")

//Используемые статические материалы
app.use(express.static(path.join(__dirname, "front", "public")))

//Для того чтобы Express понимал тело запроса
app.use(express.urlencoded({ extended: true }))

//Типа база данных
let users = [];




//Загрузка данных при старте
try {
    const data = fs.readFileSync(usersFile, "utf-8")
    users = JSON.parse(data);
    console.log("Загружено пользователей:", users.length)
} catch (err) {
    console.error("Ошибка при чтении users.json:", err);
}

//Роутинг
app.get("/page", (req, res) => {
    res.sendFile(path.join(__dirname, "views", "index.html"))
})

app.get("/form", (req, res) => {
    res.render("form", {
        title: "Форма",
        year: new Date().getFullYear()
    })
})

app.get("/", (req, res) => {
    res.send("Привет от Express-сервера ghgfgfg 👋")
});

app.get("/about", (req, res) => {
    res.render("about", {
        title: "О проекте",
        year: new Date().getFullYear()
    })
})

app.get("/json", (req, res) => {
    res.json({
        name: "Дмитрий",
        studying: true,
        level: "junior"
    })
})

//Отображение пользователей
app.get("/users", (req, res) => {
    const isAdultFilter = req.query.filter === "adult";

    let filteredUsers = users;

    if (isAdultFilter) {
        filteredUsers = users
            .filter(user => user.age >= 18 && user.age <= 99)
            .sort((a, b) => a.age - b.age);
    }

    res.render("users", {
        users: filteredUsers, // ← используем фильтрованный массив
        title: "Список пользователей",
        year: new Date().getFullYear(),
        isAdultFilter
    });
})

//Обработка форм POST-запрос
app.post("/submit", async (req, res) => {
    const username = req.body.username;
    const age = req.body.age;

    if (!username || username.trim() === "") {
        return res.send("<p>Имя не может быть пустым. <a href='/form'>Назад</a></p>");
    }

    if (!age || isNaN(age) || age <= 0) {
        return res.send("<p>Возраст должен быть положительным числом. <a href='/form'>Назад</a></p>");
    }

    try {
        await pool.query(
            "INSERT INTO users (name, age) VALUES ($1, $2)",
            [username, Number(age)]
        );

        console.log(`✅ Сохранено: ${username}, ${age}`);

        res.send(`<h2>Привет, ${username} ${age} лет!</h2> Данные сохранены. <h2><a href="/users">Посмотреть данные</a></h2>`);
    } catch (err) {
        console.error("❌ Ошибка при добавлении в БД:", err);
        res.status(500).send("Ошибка при сохранении");
    }
});

//Очистка массива с users
app.post("/clear", (req, res) => {
    users.length = 0;
    console.log("Список пользователей очищен.")
    

    saveUsersToFile(() => {
        res.redirect("/users")
    });
})

//Удаление выбранного пользователя
app.post("/delete/:id", (req, res) => {
    const idToDelete = Number(req.params.id);
    users = users.filter(user => user.id !== idToDelete)
    console.log(`Удалён пользователь с ID: ${idToDelete}`);
    res.redirect("/users");

    saveUsersToFile(() => {
        res.redirect("/users")
    });
})


//Функция сохранения
function saveUsersToFile(callback) {
    fs.writeFile(usersFile, JSON.stringify(users, null, 2), (err) => {
       if (err) {
            console.error("Ошибка при сохранении:", err);
        } else {
            console.log("Список пользователей сохранён.");
        }
        
        if(callback) callback();
    })
}

//Ссылка на локальный сервер
app.listen(PORT, () => {
    console.log(`Сервер работает: http://localhost:${PORT}`);
})