const path = require('node:path');
const express = require('express');
const axios = require('axios');
const app = express();

app.set('view engine', 'pug');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(__dirname + '/public'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

try {
    process.loadEnvFile(path.join(__dirname, '.env'));
} catch (error) {
    if (error.code !== 'ENOENT') throw error;
}

const token = process.env.PRIVATE_APP_ACCESS?.trim();
if (!token) throw new Error('Set PRIVATE_APP_ACCESS in your local .env file.');

const plants = axios.create({
    baseURL: 'https://api.hubapi.com/crm/v3/objects/2-74850791',
    headers: { Authorization: `Bearer ${token}` },
    timeout: 8000,
    maxRedirects: 0
});

const fields = ['name', 'species', 'light_requirements'];
const formTitle = 'Update Custom Object Form | Integrating With HubSpot I Practicum';

app.get('/', async (req, res) => {
    try {
        const records = [];
        let after;
        do {
            const { data } = await plants.get('', {
                params: { properties: fields.join(','), limit: 100, after }
            });
            records.push(...data.results);
            after = data.paging?.next?.after;
        } while (after);
        res.render('homepage', { title: 'Plants | HubSpot Practicum', records });
    } catch {
        res.status(502).send('Could not load plants from HubSpot.');
    }
});

app.get('/update-cobj', (req, res) => {
    res.render('updates', { title: formTitle, values: {} });
});

app.post('/update-cobj', async (req, res) => {
    const values = Object.fromEntries(fields.map(field => [
        field, typeof req.body[field] === 'string' ? req.body[field].trim() : ''
    ]));
    if (fields.some(field => !values[field] || values[field].length > 255)) {
        return res.status(400).render('updates', {
            title: formTitle, values, error: 'Enter 1 to 255 characters in each field.'
        });
    }

    try {
        await plants.post('', { properties: values });
        res.redirect(303, '/');
    } catch {
        res.status(502).render('updates', {
            title: formTitle, values,
            error: 'HubSpot did not confirm the save. Check the homepage before retrying.'
        });
    }
});

/** 
* * This is sample code to give you a reference for how you should structure your calls. 

* * App.get sample
app.get('/contacts', async (req, res) => {
    const contacts = 'https://api.hubspot.com/crm/v3/objects/contacts';
    const headers = {
        Authorization: `Bearer ${PRIVATE_APP_ACCESS}`,
        'Content-Type': 'application/json'
    }
    try {
        const resp = await axios.get(contacts, { headers });
        const data = resp.data.results;
        res.render('contacts', { title: 'Contacts | HubSpot APIs', data });      
    } catch (error) {
        console.error(error);
    }
});

* * App.post sample
app.post('/update', async (req, res) => {
    const update = {
        properties: {
            "favorite_book": req.body.newVal
        }
    }

    const email = req.query.email;
    const updateContact = `https://api.hubapi.com/crm/v3/objects/contacts/${email}?idProperty=email`;
    const headers = {
        Authorization: `Bearer ${PRIVATE_APP_ACCESS}`,
        'Content-Type': 'application/json'
    };

    try { 
        await axios.patch(updateContact, update, { headers } );
        res.redirect('back');
    } catch(err) {
        console.error(err);
    }

});
*/


const port = Number(process.env.PORT || 3000);
app.listen(port, '127.0.0.1', () => console.log(`Listening on http://127.0.0.1:${port}`));
