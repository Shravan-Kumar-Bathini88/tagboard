/*
Title: auth.js
Authors: Nicholas.Ebsworth
Last Update: 20/04/2023

Handles setup and execution of passport authorisation
Authorisation is integrated with AD using ldap and the settings in this file
Configured to allow continuious auth across a login session

Passport JS ldap docs:
https://www.passportjs.org/packages/passport-ldapauth
*/

var passport = require('passport');
var ldapStrategy = require('passport-ldapauth');

// set the setting for LDAP connection
var OPTS = {
    server: {
        url: 'ldap://ldap.forumsys.com:389',
        bindDN: 'cn=read-only-admin,dc=example,dc=com',
        bindCredentials: 'password',
        searchBase: 'dc=example,dc=com',
        searchFilter: '(uid={{username}})',
    },
    session: true,
    handleErrorsAsFailures: true,
    failureErrorCallback: function(err){console.log(err);}
}

/*
test server settings (username= newton, password=password)

url: 'ldap://ldap.forumsys.com:389',
bindDN: 'cn=read-only-admin,dc=example,dc=com',
bindCredentials: 'password',
searchBase: 'dc=example,dc=com',
searchFilter: '(uid={{username}})',

*/

// configure 
passport.use(new ldapStrategy( OPTS, function(user, done) {

    // here is where the check for admin can exist

    console.log("Passport LDAP authentication");
    done(null, {username: user.username});
} ));

// Functions that carry user into new pages in session
passport.serializeUser((user, done) => { return done(null, {username: user.username}); });
passport.deserializeUser((obj, done) => { return done(null, obj); });

// check that a user exists in this session, if not then send to login
function isUser(req, res, next)
{
  if (req.user)
    next();
  else
    res.redirect('/?return=' + req.originalUrl);
}

// function isAdmin(req, res, next)
// {
//   if (req.user && req.user.isAdmin)
//     next();
//   else
//     res.redirect('/?return=' + req.originalUrl);
// }

module.exports = {
    isUser : isUser,
    //isAdmin : isAdmin
  };