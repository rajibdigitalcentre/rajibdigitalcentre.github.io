const launchMessage = document.getElementById('dropTitle');
if (location.protocol === 'file:') {
  launchMessage.textContent = 'Open through a local server';
  document.getElementById('prompt').textContent = 'Extract the entire ZIP. On Windows with Python 3, open Start-RDC.cmd. Or run python run_local.py in the project folder. GitHub Pages also works.';
  document.getElementById('browse').hidden = true;
} else {
  import('./app.js').catch(error => {
    launchMessage.textContent = 'The workspace could not load';
    document.getElementById('prompt').textContent = error.message + ' · Check the installation and refresh.';
  });
}
