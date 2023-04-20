var passport = require('passport');
var ldapStrategy = require('passport-ldapauth');

var OPTS = {
    server: {
        url: 'ldap://ldap.forumsys.com:389',
        bindDN: 'cn=read-only-admin,dc=example,dc=com',
        bindCredentials: 'password',
        searchBase: 'dc=example,dc=com',
        searchFilter: '(uid={{username}})',
    },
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

passport.use(new ldapStrategy( OPTS, function(user, done) {
    console.log("Passport LDAP authentication");
    done(null, user);
} ));

passport.serializeUser((user, done) => { done(null, user); });

passport.deserializeUser((obj, done) => { done(null, obj); });

function isUser(req, res, next)
{
  if (req.user)
    next();
  else
    res.redirect('/?return=' + req.originalUrl);
}

function isAdmin(req, res, next)
{
  if (req.user && req.user.isAdmin)
    next();
  else
    res.redirect('/?return=' + req.originalUrl);
}

module.exports = {
    isUser : isUser,
    isAdmin : isAdmin
  };