var passport = require('passport');
var ldapStrategy = require('passport-ldapauth');

var options = {
    server: {
        url: '',
        bindDN: '',
        bindCredentials: '',
        searchBase: '',
        searchFilter: '',
        searchAttributes: [],
        tlsOptions: {},
    }
}

passport.use(new ldapStrategy({ options, function(user, done) {
    console.log("Passport LDAP authentication");
    done(null, user);
} }));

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